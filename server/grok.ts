import type { z } from "zod";
import { AiError, parseAiJson } from "../src/lib/ai-schemas.js";

type GrokResponse = {
  choices?: { message?: { content?: string | null }; finish_reason?: string | null }[];
};

export function extractJsonText(raw: string): string {
  let text = raw.replace(/^\uFEFF/, "").trim();
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return text.slice(firstBrace, lastBrace + 1);
  }
  return text;
}

export async function grokJson(
  system: string,
  user: string,
  maxTokens = 2500,
  temperature = 0.3,
  options: { fast?: boolean } = {},
): Promise<string> {
  const key = process.env.XAI_API_KEY?.trim();
  if (!key) {
    throw new AiError(
      503,
      "missing_key",
      "AI is not configured. Add XAI_API_KEY to the server environment and redeploy.",
    );
  }
  const model = process.env.XAI_MODEL?.trim() || "grok-4.20-0309-non-reasoning";
  const effectiveMaxTokens = Math.max(maxTokens, 1200);
  const messages = [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
  const effort =
    (options.fast ?? true) && /grok-3-mini/i.test(model)
      ? { reasoning_effort: "low" }
      : {};
  let response = await send(key, {
    model,
    temperature,
    max_tokens: effectiveMaxTokens,
    response_format: { type: "json_object" },
    messages,
    ...effort,
  });
  if (response.status === 400) {
    response = await send(key, {
      model,
      temperature,
      max_tokens: effectiveMaxTokens,
      messages,
    });
  }
  if (response.status === 401 || response.status === 403) {
    throw new AiError(502, "unauthorized", "The AI key was rejected. Check XAI_API_KEY on the server.");
  }
  if (response.status === 429) {
    throw new AiError(429, "rate_limit", "The assistant is busy. Wait a moment and try again.");
  }
  if (!response.ok) {
    console.error("xAI request failed", response.status);
    throw new AiError(502, "upstream", "The assistant could not complete this request. Your CV was not changed.");
  }
  let payload: GrokResponse;
  try {
    payload = (await response.json()) as GrokResponse;
  } catch {
    throw new AiError(502, "upstream", "The assistant returned an unreadable response. Your CV was not changed.");
  }
  const choice = payload.choices?.[0];
  if (choice?.finish_reason === "length") {
    throw new AiError(502, "incomplete", "The assistant returned an incomplete result. Shorten the notes and try again.");
  }
  const text = choice?.message?.content?.trim();
  if (!text) throw new AiError(502, "empty", "No result was returned. Please try again.");
  return extractJsonText(text);
}

/**
 * Calls grokJson and parses against a Zod schema with normalization + 1 automatic repair retry
 * so minor formatting drift never causes HTTP 502.
 */
export async function grokStructuredJson<S extends z.ZodTypeAny>(
  system: string,
  user: string,
  schema: S,
  maxTokens = 2500,
  temperature = 0.3,
  normalize?: (raw: unknown) => unknown,
): Promise<z.output<S>> {
  const tryParse = (text: string): z.output<S> | null => {
    try {
      const parsed = JSON.parse(extractJsonText(text));
      const candidate = normalize ? normalize(parsed) : parsed;
      const result = schema.safeParse(candidate);
      if (result.success) return result.data;
      // Try unwrapping single-key envelope like { result: {...} } or { data: {...} }
      if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
        const keys = Object.keys(candidate as Record<string, unknown>);
        if (keys.length === 1) {
          const inner = (candidate as Record<string, unknown>)[keys[0]!];
          const innerNorm = normalize ? normalize(inner) : inner;
          const unwrapped = schema.safeParse(innerNorm);
          if (unwrapped.success) return unwrapped.data;
        }
      }
      return null;
    } catch {
      return null;
    }
  };

  const first = await grokJson(system, user, maxTokens, temperature, { fast: true });
  const parsedFirst = tryParse(first);
  if (parsedFirst !== null) return parsedFirst;

  // Automatic 1x repair retry with explicit JSON-only instruction
  const repaired = await grokJson(
    system + " CRITICAL: Return ONLY a single valid JSON object matching the exact requested keys and types. No markdown, no wrapper object, no extra commentary.",
    JSON.stringify({
      originalRequest: user.slice(0, 4000),
      previousInvalidOutput: first.slice(0, 2000),
      instruction: "Fix the JSON structure so every required key has the exact expected type and array bounds.",
    }),
    Math.max(maxTokens, 1600),
    0.1,
    { fast: true },
  );
  const parsedRetry = tryParse(repaired);
  if (parsedRetry !== null) return parsedRetry;

  // Final fallback through parseAiJson for consistent error code
  return parseAiJson(repaired, schema);
}

async function send(key: string, body: unknown) {
  try {
    return await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(45_000),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new AiError(504, "timeout", "The assistant took too long. Please try again.");
    }
    console.error("xAI network error");
    throw new AiError(502, "upstream", "The assistant could not be reached. Your CV was not changed.");
  }
}
