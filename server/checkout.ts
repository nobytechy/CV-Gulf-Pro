import { z } from "zod";
import { json, post } from "./http.js";
import { preparePaynowCheckout } from "./paynow.js";

const CreateInput = z.object({
  reference: z.string().trim().max(40).optional(),
});

export const createCheckoutRoute = post(CreateInput, async (data) => {
  const reference = data.reference?.replace(/[^\w-]/g, "").slice(0, 40) || `cvgulf-${Date.now()}`;
  return preparePaynowCheckout(reference);
});

export async function verifyCheckoutRoute(request: Request) {
  if (request.method !== "GET") return json({ error: "Method not allowed", code: "method" }, 405);
  const reference = new URL(request.url).searchParams.get("reference")?.trim() ?? "";
  const prepared = preparePaynowCheckout(reference || "preview");
  // TODO(developer): look up the Paynow result for this reference and return
  // unlocked: true only after a verified Paid callback. Demo unlocks happen
  // in the browser and are not confirmed here.
  return json({ ...prepared, unlocked: false, reference: reference || null });
}
