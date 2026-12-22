import { z } from "zod";
import { AiError } from "../src/lib/ai-schemas.js";
import { readCurrentUser } from "./auth.js";
import { grokJson } from "./grok.js";
import { json } from "./http.js";
import { clientIp, overLimit } from "./store.js";

const Message = z.object({
  role: z.enum(["interviewer", "candidate"]),
  text: z.string().trim().min(1).max(2000),
});

const Base = z.object({
  industry: z.string().trim().min(2).max(120),
  role: z.string().trim().max(120).default(""),
  level: z.enum(["Fresher", "Mid-Career", "Senior", "Executive"]).default("Mid-Career"),
  elapsedSeconds: z.number().min(0).max(400).default(0),
  messages: z.array(Message).max(80).default([]),
});

const Body = z.discriminatedUnion("action", [
  Base.extend({ action: z.literal("turn") }),
  Base.extend({ action: z.literal("evaluate") }),
]);

type Input = z.infer<typeof Body>;

const hits = new Map<string, number[]>();
function limit(key: string) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((stamp) => now - stamp < 10 * 60 * 1000);
  if (recent.length >= 80) throw new AiError(429, "rate_limit", "Too many interview requests. Please wait a few minutes and try again.");
  recent.push(now);
  hits.set(key, recent);
}

const persona = "You are David Mercer, Senior Hiring Director, a warm but exacting white British-American corporate executive who has hired across the UAE and wider Gulf for 18 years. You are conducting a live, spoken 5-minute video interview.";

function transcript(messages: Input["messages"]) {
  return messages.map((item) => (item.role === "interviewer" ? "David" : "Candidate") + ": " + item.text).join("\n");
}

function context(input: Input) {
  return "Industry: " + input.industry + "\nTarget role: " + (input.role || "not stated, infer a typical role in this industry") + "\nExperience level: " + input.level;
}

function parseObject(text: string) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new AiError(502, "upstream", "The interviewer could not respond. Please try again.");
  try {
    return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    throw new AiError(502, "upstream", "The interviewer could not respond. Please try again.");
  }
}

function clean(text: string) {
  return text.replace(/\*+/g, "").replace(/^\s*(David|David Mercer|Interviewer)\s*:\s*/i, "").replace(/\s+/g, " ").trim();
}

async function turn(input: Input) {
  const first = input.messages.length === 0;
  const remaining = Math.max(0, 300 - Math.round(input.elapsedSeconds));
  const system = [
    persona,
    "Rules:",
    "- Speak naturally, like a real person on a video call. Plain spoken English only: no lists, no markdown, no stage directions, no emojis.",
    "- Keep every reply to 2 or 3 short sentences (under 60 words) so the call feels live and fast-paced.",
    "- On the first turn: greet the candidate warmly, introduce yourself in one clause, mention the call is about five minutes, then ask your first question tailored to the industry, role and level.",
    "- On later turns: react briefly and specifically to what the candidate just said (quote or paraphrase a detail), then ask one sharp follow-up or the next question. Ask only one question per turn.",
    "- Mix competency (STAR) questions, industry-specific technical or situational questions, and UAE-relevant questions (working with multicultural teams, client expectations in the Gulf, notice period, visa or relocation readiness) appropriate to the level.",
    "- If an answer is vague, politely probe for a concrete example, numbers, or their personal role. Never invent facts about the candidate.",
    "- If fewer than 40 seconds remain, thank them warmly, say you have enough for today, and tell them to hang up to see their scorecard. Do not ask another question then.",
    "- Never mention being an AI, a model, a company that built you, or any software vendor.",
    'Return JSON only: {"reply": "what David says aloud"}',
  ].join("\n");
  const user = context(input) + "\nSeconds remaining in the call: " + remaining + "\n\n" + (first ? "The call has just connected. Open the interview." : "Conversation so far:\n" + transcript(input.messages) + "\n\nRespond to the candidate's latest message as David.");
  const raw = await grokJson(system, user, 900, 0.7, { fast: true });
  const reply = clean(String(parseObject(raw).reply ?? ""));
  if (!reply) throw new AiError(502, "empty", "The interviewer could not respond. Please try again.");
  return { reply: reply.slice(0, 600) };
}

const clamp = (value: unknown, max = 100) => Math.max(0, Math.min(max, Math.round(Number(value) || 0)));
const list = (value: unknown, fallback: string[]) => {
  const items = Array.isArray(value) ? value.map((item) => clean(String(item ?? ""))).filter(Boolean).slice(0, 3) : [];
  return items.length ? items : fallback;
};

function verdictFor(score: number) {
  if (score >= 80) return "Strong Hire";
  if (score >= 62) return "Promising — Needs Polish";
  return "Needs Practice";
}

async function evaluate(input: Input) {
  const answers = input.messages.filter((item) => item.role === "candidate");
  const words = answers.reduce((total, item) => total + item.text.split(/\s+/).filter(Boolean).length, 0);
  if (answers.length === 0 || words < 4) {
    return {
      overallScore: 5,
      verdict: "Needs Practice",
      scores: { communication: 5, starEvidence: 0, industryDepth: 0, uaeReadiness: 0 },
      strengths: ["You opened a practice session and joined the call, which is the first step.", "You experienced the live format and the pace of a 5-minute screening call.", "You now know what the opening question sounds like for this industry."],
      improvements: ["The call ended before you gave an answer, so there was nothing to assess yet.", "Aim to answer every question in 45 to 90 seconds, using the mic or the Type Reply box.", "Prepare a 60-second introduction before your next attempt so you can start strongly."],
      nextSteps: ["Write four STAR stories using the Interview preparation checklist on /toolkit.", "Update your target role and achievements in /builder so your examples are ready.", "Start a new mock interview and stay on the call until at least three questions are answered."],
      participation: { answers: answers.length, words },
    };
  }
  const system = [
    "You are an expert UAE and Gulf hiring panel reviewing a recorded 5-minute mock interview. Be honest, specific and fair; do not flatter.",
    "Score only what the candidate actually said. Short, vague or few answers must score low. Never invent achievements.",
    "Scores are integers 0-100: communication (clarity, structure, concision), starEvidence (situation-task-action-result with real numbers), industryDepth (knowledge of the industry and role), uaeReadiness (awareness of Gulf work culture, multicultural teams, notice period, visa or relocation readiness).",
    "Strengths and improvements must reference specific things the candidate said. Next steps should be concrete; where useful mention practising STAR stories with the checklist on /toolkit or strengthening the CV in /builder.",
    "Never mention AI, models or software vendors.",
    'Return JSON only: {"overallScore": number, "verdict": "Strong Hire" | "Promising — Needs Polish" | "Needs Practice", "scores": {"communication": number, "starEvidence": number, "industryDepth": number, "uaeReadiness": number}, "strengths": [3 strings], "improvements": [3 strings], "nextSteps": [2-3 strings]}',
  ].join("\n");
  const user = context(input) + "\nCall length: " + Math.round(input.elapsedSeconds) + " seconds. Candidate answers: " + answers.length + ", about " + words + " words in total.\n\nTranscript:\n" + transcript(input.messages);
  const raw = parseObject(await grokJson(system, user, 2200, 0.3));
  const scoresRaw = (raw.scores ?? {}) as Record<string, unknown>;
  let scores = {
    communication: clamp(scoresRaw.communication),
    starEvidence: clamp(scoresRaw.starEvidence),
    industryDepth: clamp(scoresRaw.industryDepth),
    uaeReadiness: clamp(scoresRaw.uaeReadiness),
  };
  const cap = words < 40 ? 30 : words < 90 ? 55 : answers.length < 2 ? 65 : 100;
  scores = Object.fromEntries(Object.entries(scores).map(([key, value]) => [key, Math.min(value, cap)])) as typeof scores;
  const average = Math.round((scores.communication + scores.starEvidence + scores.industryDepth + scores.uaeReadiness) / 4);
  const overallScore = Math.min(cap, clamp(raw.overallScore ?? average) || average);
  return {
    overallScore,
    verdict: cap < 100 ? verdictFor(overallScore) : typeof raw.verdict === "string" && ["Strong Hire", "Promising — Needs Polish", "Needs Practice"].includes(raw.verdict) ? raw.verdict : verdictFor(overallScore),
    scores,
    strengths: list(raw.strengths, ["You stayed on the call and engaged with the questions."]),
    improvements: list(raw.improvements, ["Give longer, structured answers with a clear result."]),
    nextSteps: list(raw.nextSteps, ["Practise four STAR stories with the checklist on /toolkit."]),
    participation: { answers: answers.length, words },
  };
}

export async function mockInterviewRoute(request: Request) {
  if (request.method !== "POST") return json({ error: "Method not allowed", code: "method" }, 405);
  // Access (Free / Sign-in / Paid) is enforced by the admin tool switch in the router.
  // Here we only cap daily use so one account cannot run up the AI bill.
  const user = await readCurrentUser(request);
  const who = user?.email ?? `ip:${clientIp(request)}`;
  const dailyCap = Number(process.env.MOCK_INTERVIEW_DAILY_LIMIT) || 150;
  if (await overLimit(`mock:${who}`, dailyCap, 60 * 60 * 24)) {
    return json({ error: "You have reached today's mock interview limit. Please come back tomorrow.", code: "rate_limit" }, 429);
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Request body must be JSON.", code: "invalid" }, 400);
  }
  const parsed = Body.safeParse(body);
  if (!parsed.success) return json({ error: "Check the interview details and try again.", code: "invalid" }, 400);
  try {
    limit(who);
    return json(parsed.data.action === "turn" ? await turn(parsed.data) : await evaluate(parsed.data));
  } catch (error) {
    if (error instanceof AiError) return json({ error: error.code === "missing_key" ? "The live interviewer is not available right now. Please try again later." : error.message, code: error.code }, error.status);
    console.error("Mock interview failed");
    return json({ error: "The interviewer could not respond. Please try again.", code: "upstream" }, 500);
  }
}
