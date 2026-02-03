/**
 * Client billing API — calls Edge Functions only. No secrets; auth via session.
 */

import { supabase } from '@/integrations/supabase/client';

export type ChargeStatus = 'succeeded' | 'failed' | 'pending';

export interface ChargeRequest {
  amountCents: number;
  currency?: string;
  planId?: string;
  cardToken?: string;
}

export interface ChargeResponse {
  success: boolean;
  transactionId?: string;
  providerTransactionId?: string | null;
  checkoutToken?: string; // For Helcim Pay modal
  secretToken?: string; // For Helcim Pay modal
  status: ChargeStatus;
  errorMessage?: string;
  error?: string; // For response checking in billingApi.ts
}

export interface VerifyResponse {
  transactionId: string;
  providerTransactionId: string | null;
  status: ChargeStatus;
}

export async function createCharge(
  request: ChargeRequest
): Promise<ChargeResponse> {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();
  if (sessionError || !session?.access_token) {
    throw new Error('Not authenticated');
  }

  const { data, error } = await supabase.functions.invoke<ChargeResponse>(
    'billing-charge',
    {
      body: {
        amountCents: request.amountCents,
        currency: request.currency ?? 'USD',
        planId: request.planId,
      },
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    }
  );

  if (error) throw error;
  if (data?.error && typeof data.error === 'string') throw new Error(data.error);
  if (!data) throw new Error('No response');
  return data as ChargeResponse;
}

export async function verifyTransaction(
  transactionId: string
): Promise<VerifyResponse> {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();
  if (sessionError || !session?.access_token) {
    throw new Error('Not authenticated');
  }

  const { data, error } = await supabase.functions.invoke<VerifyResponse>(
    'billing-verify',
    {
      body: { transactionId },
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    }
  );

  if (error) throw error;
  if (!data) throw new Error('No response');
  return data as VerifyResponse;
}
