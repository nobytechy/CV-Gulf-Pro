import { Buffer } from "node:buffer";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { AiError } from "../src/lib/ai-schemas.js";

export async function extractUpload(mimeType: string | undefined, dataBase64: string) {
  const payload = dataBase64.includes(",") ? dataBase64.slice(dataBase64.indexOf(",") + 1) : dataBase64;
  let bytes: Buffer;
  try {
    bytes = Buffer.from(payload, "base64");
  } catch {
    throw new AiError(400, "invalid", "The file could not be read. Paste the CV text instead.");
  }
  if (bytes.length < 16) throw new AiError(400, "invalid", "The file was empty.");
  if (bytes.length > 3_500_000) {
    throw new AiError(413, "too_large", "That file is too large. Use a CV under 3 MB, or paste the text.");
  }
  try {
    if (mimeType === "application/pdf") return pdfText(new Uint8Array(bytes));
    if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      const result = await mammoth.extractRawText({ buffer: bytes });
      return result.value;
    }
    return bytes.toString("utf8");
  } catch {
    throw new AiError(422, "no_cv_text", "No readable text was found. Paste the CV text, or upload a text-based PDF or Word file.");
  }
}

async function pdfText(data: Uint8Array) {
  const pdf = await getDocumentProxy(data);
  const extracted = await extractText(pdf, { mergePages: true });
  return extracted.text;
}
