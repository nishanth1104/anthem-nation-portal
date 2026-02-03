import { supabase } from '@/integrations/supabase/client';
import type { PlanType } from '@/lib/types';

// Plan amounts
const PLAN_AMOUNTS: Record<PlanType, number> = {
  song: 500,
  tune: 1300,
  anthem: 2500,
};

// Plan display names
const PLAN_NAMES: Record<PlanType, string> = {
  song: 'Shorts Factory',
  tune: 'Channel Ops',
  anthem: 'Full Machine',
};

// Card types for simulation
const CARD_TYPES = ['VISA', 'MASTERCARD', 'AMEX', 'DISCOVER'] as const;

/**
 * Generate a mock transaction ID
 */
function generateTransactionId(): string {
  return `TEST-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

/**
 * Generate a mock card last 4 digits
 */
function generateCardLast4(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

/**
 * Get a random card type
 */
function getRandomCardType(): string {
  return CARD_TYPES[Math.floor(Math.random() * CARD_TYPES.length)];
}

export interface SimulatePaymentOptions {
  plan: PlanType;
  email: string;
  /**
   * Optional: Provide these to avoid relying on email lookups (which can differ
   * between schema versions). When present, the webhook will activate the
   * subscription for this exact account/user.
   */
  accountId?: string;
  userId?: string;
  cardType?: string;
  cardLast4?: string;
  customAmount?: number;
}

export interface SimulatePaymentResult {
  success: boolean;
  transactionId: string;
  plan: PlanType;
  amount: number;
  error?: string;
}

/**
 * Simulate a successful payment through the webhook
 */
export async function simulatePayment(
  options: SimulatePaymentOptions
): Promise<SimulatePaymentResult> {
  const { plan, email, accountId, userId, cardType, cardLast4, customAmount } = options;
  
  const amount = customAmount || PLAN_AMOUNTS[plan];
  const transactionId = generateTransactionId();
  
  const payload = {
    transactionId,
    status: 'APPROVED',
    amount: amount.toFixed(2),
    customerCode: email,
    accountId,
    userId,
    cardType: cardType || getRandomCardType(),
    cardNumber: `XXXX-XXXX-XXXX-${cardLast4 || generateCardLast4()}`,
  };

  try {
    console.log('Simulating payment with payload:', payload);
    
    const { data, error } = await supabase.functions.invoke('payment-webhook', {
      body: payload,
    });

    if (error) {
      throw new Error(error.message);
    }

    console.log('Payment simulation result:', data);

    // Defensive sync: in some environments the webhook may not upsert due to schema drift
    // (e.g. missing UNIQUE constraint for onConflict), so we also ensure the subscription
    // row is active client-side when accountId is known.
    if (accountId) {
      const now = new Date();
      const periodStart = now.toISOString();
      const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

      // Try update first
      const { data: updated, error: updateErr } = await supabase
        .from('subscriptions')
        .update({
          plan,
          status: 'active',
          current_period_start: periodStart,
          current_period_end: periodEnd,
          price_monthly: amount,
          provider: 'payment_processor',
          helcim_subscription_id: transactionId,
        })
        .eq('account_id', accountId)
        .select('id');

      // If no row updated, insert one
      if (!updateErr && (!updated || updated.length === 0)) {
        await supabase.from('subscriptions').insert({
          account_id: accountId,
          plan,
          status: 'active',
          current_period_start: periodStart,
          current_period_end: periodEnd,
          price_monthly: amount,
          provider: 'payment_processor',
          helcim_subscription_id: transactionId,
        } as any);
      }

      // Also update the account plan for UI surfaces that read from accounts.plan
      await supabase.from('accounts').update({ plan }).eq('id', accountId);
    }

    return {
      success: true,
      transactionId,
      plan,
      amount,
    };
  } catch (err) {
    console.error('Payment simulation error:', err);
    return {
      success: false,
      transactionId,
      plan,
      amount,
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

/**
 * Simulate a failed payment (for testing error handling)
 */
export async function simulateFailedPayment(
  email: string,
  plan: PlanType = 'song'
): Promise<SimulatePaymentResult> {
  const amount = PLAN_AMOUNTS[plan];
  const transactionId = generateTransactionId();
  
  const payload = {
    transactionId,
    status: 'DECLINED',
    amount: amount.toFixed(2),
    customerCode: email,
    cardType: 'VISA',
    cardNumber: 'XXXX-XXXX-XXXX-0000',
    declineReason: 'Insufficient funds',
  };

  try {
    console.log('Simulating failed payment:', payload);
    
    const { data, error } = await supabase.functions.invoke('payment-webhook', {
      body: payload,
    });

    // The webhook should handle this gracefully
    console.log('Failed payment simulation result:', data);

    return {
      success: true, // The simulation itself succeeded
      transactionId,
      plan,
      amount,
    };
  } catch (err) {
    return {
      success: false,
      transactionId,
      plan,
      amount,
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

/**
 * Simulate subscription expiration by updating the subscription end date to past
 */
export async function simulateSubscriptionExpiry(
  accountId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('subscriptions')
      .update({
        status: 'past_due',
        current_period_end: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // Yesterday
      })
      .eq('account_id', accountId);

    if (error) throw error;

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}

/**
 * Clear all test data for a user (subscriptions, invoices, notifications)
 */
export async function clearTestData(
  accountId: string,
  userId: string
): Promise<{ success: boolean; error?: string; cleared: string[] }> {
  const cleared: string[] = [];
  
  try {
    // Delete subscriptions
    const { error: subError } = await supabase
      .from('subscriptions')
      .delete()
      .eq('account_id', accountId);
    
    if (!subError) cleared.push('subscriptions');

    // Delete invoices and line items (cascade should handle line items)
    const { error: invError } = await supabase
      .from('invoices')
      .delete()
      .eq('account_id', accountId);
    
    if (!invError) cleared.push('invoices');

    // Delete notifications
    const { error: notifError } = await supabase
      .from('notifications')
      .delete()
      .eq('user_id', userId);
    
    if (!notifError) cleared.push('notifications');

    return { success: true, cleared };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error',
      cleared,
    };
  }
}

/**
 * Get simulation status summary
 */
export async function getTestDataSummary(
  accountId: string,
  userId: string
): Promise<{
  subscriptions: number;
  invoices: number;
  notifications: number;
}> {
  const [subCount, invCount, notifCount] = await Promise.all([
    supabase
      .from('subscriptions')
      .select('*', { count: 'exact', head: true })
      .eq('account_id', accountId),
    supabase
      .from('invoices')
      .select('*', { count: 'exact', head: true })
      .eq('account_id', accountId),
    supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId),
  ]);

  return {
    subscriptions: subCount.count || 0,
    invoices: invCount.count || 0,
    notifications: notifCount.count || 0,
  };
}

export { PLAN_AMOUNTS, PLAN_NAMES };
