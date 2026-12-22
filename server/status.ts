export function platformStatus() {
  const whatsappConfigured = Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN?.trim() &&
      process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() &&
      process.env.WHATSAPP_TEMPLATE_NAME?.trim(),
  );
  return {
    ok: true as const,
    aiConfigured: Boolean(process.env.XAI_API_KEY?.trim()),
    firecrawlConfigured: Boolean(process.env.FIRECRAWL_API_KEY?.trim()),
    paynowConfigured: Boolean(
      process.env.PAYNOW_INTEGRATION_ID?.trim() &&
        process.env.PAYNOW_INTEGRATION_KEY?.trim() &&
        process.env.PAYNOW_RETURN_URL?.trim() &&
        process.env.PAYNOW_RESULT_URL?.trim(),
    ),
    whatsappConfigured,
    storageConfigured: Boolean(process.env.UPSTASH_REDIS_REST_URL?.trim() && process.env.UPSTASH_REDIS_REST_TOKEN?.trim()),
  };
}
