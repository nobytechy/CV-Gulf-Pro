export type AiCode =
  | "missing_key"
  | "unauthorized"
  | "rate_limit"
  | "invalid"
  | "upstream"
  | "empty"
  | "incomplete"
  | "unreadable"
  | "structure"
  | "no_cv_text"
  | "too_large"
  | "timeout"
  | "network"
  | "not_found"
  | "method"
  | "payment_required"
  | "login_required"
  | "storage_unavailable";

export class ClientError extends Error {
  code: AiCode;
  constructor(code: AiCode, message: string) {
    super(message);
    this.code = code;
    this.name = "ClientError";
  }
}

export async function postAi<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ClientError("network", "Could not reach the assistant.");
  }
  let payload: { error?: string; code?: string } & T = {} as T & { error?: string; code?: string };
  try {
    payload = (await response.json()) as typeof payload;
  } catch {
    throw new ClientError(response.status === 404 ? "not_found" : "upstream", "The assistant is unavailable.");
  }
  if (!response.ok) {
    const code = (payload.code ?? "upstream") as AiCode;
    throw new ClientError(code, payload.error || "The assistant could not complete this request.");
  }
  return payload;
}

export async function fetchHealth(): Promise<{ ok: boolean; aiConfigured: boolean } | null> {
  try {
    const response = await fetch("/api/health");
    if (!response.ok) return null;
    return (await response.json()) as { ok: boolean; aiConfigured: boolean };
  } catch {
    return null;
  }
}
