/**
 * Provider Adapter — server-only. Calls payment provider using config from env.
 * TODO: Replace mock with real provider API when docs/endpoints are available.
 */

import type { PaymentProviderConfig } from "./config.ts";

export type ChargeStatus = "succeeded" | "failed" | "pending";

export interface ChargeInput {
  amountCents: number;
  currency: string;
  idempotencyKey?: string;
  cardToken?: string;
}

export interface CheckoutSessionResult {
  checkoutToken: string;
  secretToken: string;
}

export interface ChargeResult {
  status: ChargeStatus;
  providerTransactionId: string | null;
  rawResponse: Record<string, unknown>;
  errorMessage?: string;
}

/**
 * Create a charge with the payment provider.
 * In TEST mode with no real endpoint: returns mock success for E2E testing.
 */
export async function createCharge(
  config: PaymentProviderConfig,
  input: ChargeInput
): Promise<ChargeResult> {
  // If no baseUrl is provided, use mock for local dev if testMode is on
  if (!config.baseUrl) {
    if (config.testMode) {
      return {
        status: "succeeded",
        providerTransactionId: `test_${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`,
        rawResponse: {
          test: true,
          amountCents: input.amountCents,
          currency: input.currency,
        },
      };
    }
    return {
      status: "failed",
      providerTransactionId: null,
      rawResponse: {},
      errorMessage: "Provider not configured (missing baseUrl)",
    };
  }

  try {
    // Helcim API v2 Purchase Endpoint
    const url = `${config.baseUrl}/payment/purchase`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "api-token": config.token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        terminalId: Number(config.terminalId),
        amount: input.amountCents / 100, // Helcim expects decimal amount
        currency: input.currency,
        ipAddress: "127.0.0.1", // TODO: Pass real client IP if possible
        ecommerce: true,
        cardData: input.cardToken ? { cardToken: input.cardToken } : undefined,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        status: "failed",
        providerTransactionId: data.transactionId || null,
        rawResponse: data,
        errorMessage: data.errors?.[0] || data.message || "Helcim request failed",
      };
    }

    return {
      status: data.status === "APPROVED" ? "succeeded" : "failed",
      providerTransactionId: data.transactionId?.toString() || null,
      rawResponse: data,
      errorMessage: data.status !== "APPROVED" ? (data.responseMessage || "Transaction not approved") : undefined,
    };
  } catch (error) {
    return {
      status: "failed",
      providerTransactionId: null,
      rawResponse: { error: String(error) },
      errorMessage: "Network error calling payment provider",
    };
  }
}

/**
 * Initialize a Helcim Pay checkout session (for modal).
 */
export async function initializeCheckout(
  config: PaymentProviderConfig,
  input: ChargeInput
): Promise<CheckoutSessionResult> {
  if (!config.baseUrl) {
    if (config.testMode) {
      return {
        checkoutToken: `test_token_${crypto.randomUUID()}`,
        secretToken: `test_secret_${crypto.randomUUID()}`,
      };
    }
    throw new Error("Provider not configured (missing baseUrl)");
  }

  const url = `${config.baseUrl}/helcim-pay/initialize`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "api-token": config.token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      paymentType: "purchase",
      amount: input.amountCents / 100,
      currency: input.currency,
      terminalId: Number(config.terminalId),
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    console.error(`Helcim Pay initialization failed (${response.status}):`, text);
    try {
      const data = JSON.parse(text);
      throw new Error(data.message || data.errors?.[0] || "Failed to initialize Helcim Pay");
    } catch {
      throw new Error(`Helcim Pay error: ${text || response.statusText}`);
    }
  }

  const data = await response.json();
  return data;
}

/**
 * Verify transaction status with provider (for polling if no webhook).
 */
export async function verifyTransaction(
  config: PaymentProviderConfig,
  providerTransactionId: string
): Promise<ChargeStatus> {
  // TODO: GET config.baseUrl + "/v1/transactions/" + providerTransactionId, map response to ChargeStatus.
  if (config.testMode) return "succeeded";
  return "pending";
}

/**
 * Redact secrets from raw response before storing in DB.
 */
export function redactRawResponse(raw: Record<string, unknown>): Record<string, unknown> {
  const keys = ["token", "secretKey", "secret_key", "apiKey", "api_key", "authorization"];
  const out = { ...raw };
  for (const k of keys) {
    if (k in out) (out as Record<string, unknown>)[k] = "[REDACTED]";
  }
  return out;
}
