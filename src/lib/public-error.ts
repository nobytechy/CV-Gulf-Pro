import { ClientError } from "./ai-client";

const messages: Record<string, string> = {
  missing_key: "The writing assistant is not available right now. Please try again later.",
  unauthorized: "The writing assistant is not available right now. Please try again later.",
  rate_limit: "The assistant is busy. Please wait a moment and try again.",
  invalid: "Please check the fields and try again.",
  upstream: "The assistant could not complete this request. Please try again.",
  empty: "No result was returned. Please try again.",
  incomplete: "The result was cut short. Shorten the notes and try again.",
  unreadable: "The assistant returned something we could not use. Please try again.",
  structure: "The translation could not be applied, so your original CV was kept.",
  no_cv_text: "We could not read that file. Paste the text or try another file.",
  too_large: "That file is too large. Please use a smaller one.",
  timeout: "That took too long. Please try again.",
  network: "We could not reach the assistant. Check your connection and try again.",
  not_found: "That action is not available right now.",
  method: "That action is not available right now.",
};

export function publicError(error: unknown) {
  if (error instanceof ClientError) return messages[error.code] ?? messages.upstream;
  return messages.upstream;
}
