import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

/**
 * Webhook endpoint for payment provider async status updates.
 * TODO: Verify provider signature using PAYMENT_PROVIDER_WEBHOOK_SECRET when available.
 * Until then, this is a placeholder; use billing-verify for polling.
 */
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
    const webhookSecret = Deno.env.get("PAYMENT_PROVIDER_WEBHOOK_SECRET");
    const rawBody = await req.text();
    // TODO: Verify signature, e.g. HMAC(rawBody, webhookSecret)
    if (webhookSecret) {
      const sig = req.headers.get("x-webhook-signature") ?? req.headers.get("x-signature");
      if (!sig) {
        return new Response(
          JSON.stringify({ error: "Missing signature" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      // verifySignature(rawBody, sig, webhookSecret);
    }

    const body = JSON.parse(rawBody) as {
      transactionId?: string;
      provider_transaction_id?: string;
      status?: string;
    };
    const providerTransactionId =
      body.provider_transaction_id ?? body.transactionId;
    const status = body.status;

    if (!providerTransactionId || !status) {
      return new Response(
        JSON.stringify({ error: "Missing transactionId or status" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const normalized = ["succeeded", "failed", "pending", "refunded"].includes(status)
      ? status
      : "pending";

    const { error } = await supabase
      .from("billing_transactions")
      .update({ status: normalized })
      .eq("provider_transaction_id", providerTransactionId);

    if (error) {
      return new Response(
        JSON.stringify({ error: "Update failed" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ received: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch {
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
