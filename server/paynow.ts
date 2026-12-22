/**
 * Paynow adapter stub.
 *
 * Live charges are intentionally not completed here. A developer adds
 * PAYNOW_INTEGRATION_ID, PAYNOW_INTEGRATION_KEY, PAYNOW_RETURN_URL, and
 * PAYNOW_RESULT_URL, then finishes the TODOs below before any real payment.
 *
 * Until those values exist, checkout stays in demo mode: the browser can
 * unlock lifetime access locally so PDF and Word downloads can be tested.
 * Demo unlock is not a payment and must stay labelled as a preview.
 */

export type PaynowStatus = {
  paynowConfigured: boolean;
  demoAvailable: boolean;
  mode: "demo" | "stub";
};

export function paynowStatus(): PaynowStatus {
  const configured = Boolean(
    process.env.PAYNOW_INTEGRATION_ID?.trim() &&
      process.env.PAYNOW_INTEGRATION_KEY?.trim() &&
      process.env.PAYNOW_RETURN_URL?.trim() &&
      process.env.PAYNOW_RESULT_URL?.trim(),
  );
  return {
    paynowConfigured: configured,
    demoAvailable: !configured,
    mode: configured ? "stub" : "demo",
  };
}

export type PaynowInit = PaynowStatus & {
  reference: string;
  amount: "49.00";
  currency: "AED";
  /** Present only after the TODO hash + initiate call is implemented. */
  redirectUrl: string | null;
  handoff: string;
};

/**
 * Build the Paynow initiate payload. Does not charge the customer.
 *
 * TODO(developer):
 * 1. Confirm the Paynow merchant currency. This product is 49 AED once.
 * 2. POST application/x-www-form-urlencoded to the merchant initiate URL
 *    (Paynow's documented endpoint for Integration ID + Integration Key).
 * 3. Generate the request hash with PAYNOW_INTEGRATION_KEY. Never log the key.
 * 4. Use PAYNOW_RETURN_URL for the browser return and PAYNOW_RESULT_URL
 *    for the server result callback.
 * 5. On the result URL, verify the hash, require status Paid, then record
 *    the reference. Do not trust the return URL alone.
 * 6. Only then set redirectUrl to Paynow's browser redirect.
 */
export function preparePaynowCheckout(reference: string): PaynowInit {
  const status = paynowStatus();
  const handoff = status.paynowConfigured
    ? "Paynow credentials are present, but the initiate call and hash check are still TODOs in server/paynow.ts. No charge was created."
    : "Paynow is not configured. Use the labelled demo unlock in the download dialog. That unlock is a preview, not a payment.";
  return {
    ...status,
    reference,
    amount: "49.00",
    currency: "AED",
    redirectUrl: null,
    handoff,
  };
}
