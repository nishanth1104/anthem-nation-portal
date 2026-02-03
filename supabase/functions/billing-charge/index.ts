import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { getPaymentProviderConfig } from "../_shared/config.ts";
import {
  createCharge,
  initializeCheckout,
  redactRawResponse,
} from "../_shared/providerAdapter.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid Authorization" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json() as {
      amountCents?: number;
      currency?: string;
      planId?: string;
      cardToken?: string;
    };
    const amountCents = Number(body?.amountCents);
    const currency = (body?.currency ?? "USD").toString().toUpperCase();

    if (!Number.isInteger(amountCents) || amountCents <= 0) {
      return new Response(
        JSON.stringify({ error: "Invalid amountCents" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (!/^[A-Z]{3}$/.test(currency)) {
      return new Response(
        JSON.stringify({ error: "Invalid currency" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const config = getPaymentProviderConfig();
    if (!config) {
      console.error("CRITICAL: Payment provider not configured. Check secrets.");
      return new Response(
        JSON.stringify({ error: "Payment provider not configured" }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Processing ${body?.cardToken ? 'Direct' : 'Modal'} flow for ${amountCents} ${currency}`);

    // If no cardToken is provided, initialize a checkout session for the modal
    if (!body?.cardToken) {
      console.log("Initializing Helcim Pay Modal session...");
      try {
        const checkout = await initializeCheckout(config, { amountCents, currency });
        console.log("Modal initialized successfully.");
        return new Response(
          JSON.stringify({
            success: true,
            checkoutToken: checkout.checkoutToken,
            secretToken: checkout.secretToken,
            status: "pending",
          }),
          {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      } catch (err) {
        console.error("Helcim initialization failed:", err);
        throw err;
      }
    }

    console.log("Attempting direct charge with Helcim...");
    const result = await createCharge(config, {
      amountCents,
      currency,
      idempotencyKey: body?.planId ? `plan_${body.planId}_${Date.now()}` : undefined,
      cardToken: body?.cardToken,
    });

    console.log(`Charge result: ${result.status}`);
    const rawSafe = redactRawResponse(result.rawResponse as Record<string, unknown>);

    // Dynamic schema detection: check for user_id vs account_id
    // This handles both migration variants
    const insertData: any = {
      provider_transaction_id: result.providerTransactionId,
      amount_cents: amountCents,
      currency,
      status: result.status,
      raw_response_json: rawSafe,
    };

    try {
      // 1. First try user_id (billing_core style)
      console.log("Trying to insert with user_id...");
      const { data: row, error: insertError } = await supabase
        .from("billing_transactions")
        .insert({ ...insertData, user_id: user.id })
        .select("id, provider_transaction_id, status")
        .single();

      if (insertError) {
        console.warn("Insert with user_id failed, trying account_id...");
        // 2. Fallback to account_id (billing_tables style)
        const { data: rowAcc, error: insertErrorAcc } = await supabase
          .from("billing_transactions")
          .insert({ ...insertData, account_id: accountId })
          .select("id, provider_transaction_id, status")
          .single();

        if (insertErrorAcc) {
          console.error("Both insert attempts failed:", insertErrorAcc);
          throw insertErrorAcc;
        }
        return formatResponse(rowAcc, result);
      }
      return formatResponse(row, result);
    } catch (dbError) {
      console.error("Database transaction log failed:", dbError);
      return new Response(
        JSON.stringify({ error: "Failed to save transaction record" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
  } catch (e) {
    console.error("Function exception caught:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function formatResponse(row: any, result: any) {
  const maskId = (id: string | null) =>
    id ? `${id.slice(0, 8)}****${id.slice(-4)}` : null;

  return new Response(
    JSON.stringify({
      success: result.status === "succeeded",
      transactionId: row?.id,
      providerTransactionId: maskId(row?.provider_transaction_id ?? result.providerTransactionId),
      status: result.status,
      errorMessage: result.status !== "succeeded" ? result.errorMessage : undefined,
    }),
    {
      status: result.status === "succeeded" ? 200 : 402,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    }
  );
}
