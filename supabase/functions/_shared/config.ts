/**
 * Payment provider config — server-only (Edge Functions).
 * All values from environment; never expose in client or logs.
 */

export interface PaymentProviderConfig {
  token: string;
  secretKey: string;
  merchantId: string;
  terminalId: string;
  testMode: boolean;
  baseUrl: string;
}

const env = (key: string): string => {
  const v = Deno.env.get(key);
  if (v === undefined || v === "") return "";
  return v;
};

export function getPaymentProviderConfig(): PaymentProviderConfig | null {
  const token = env("PAYMENT_PROVIDER_TOKEN");
  const secretKey = env("PAYMENT_PROVIDER_SECRET_KEY");
  const merchantId = env("PAYMENT_PROVIDER_MERCHANT_ID");
  const terminalId = env("PAYMENT_PROVIDER_TERMINAL_ID");
  const testMode = env("PAYMENT_PROVIDER_TEST_MODE") === "true";
  const baseUrl = env("PAYMENT_PROVIDER_BASE_URL") || "";

  if (!token || !secretKey) return null;
  return {
    token,
    secretKey,
    merchantId,
    terminalId,
    testMode,
    baseUrl,
  };
}
