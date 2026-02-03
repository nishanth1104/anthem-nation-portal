import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { getPaymentProviderConfig } from "../_shared/config.ts";
import { verifyTransaction } from "../_shared/providerAdapter.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "GET" && req.method !== "POST") {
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

    let transactionId: string | null;
    if (req.method === "POST") {
      const body = await req.json() as { transactionId?: string; transaction_id?: string };
      transactionId = body?.transactionId ?? body?.transaction_id ?? null;
    } else {
      const url = new URL(req.url);
      transactionId = url.searchParams.get("transactionId") ?? url.searchParams.get("transaction_id");
    }

    if (!transactionId) {
      return new Response(
        JSON.stringify({ error: "Missing transactionId" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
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

    // transactionId can be our billing_transactions.id or provider_transaction_id
    const { data: row, error: fetchError } = await supabase
      .from("billing_transactions")
      .select("id, provider_transaction_id, status, user_id")
      .or(`id.eq.${transactionId},provider_transaction_id.eq.${transactionId}`)
      .eq("user_id", user.id)
      .limit(1)
      .single();

    if (fetchError || !row) {
      return new Response(
        JSON.stringify({ error: "Transaction not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const config = getPaymentProviderConfig();
    let status = (row as { status: string }).status;
    if (config && status === "pending" && (row as { provider_transaction_id: string | null }).provider_transaction_id) {
      const providerStatus = await verifyTransaction(
        config,
        (row as { provider_transaction_id: string }).provider_transaction_id
      );
      if (providerStatus !== "pending") {
        status = providerStatus;
        await supabase
          .from("billing_transactions")
          .update({ status })
          .eq("id", (row as { id: string }).id);
      }
    }

    const maskId = (id: string | null) =>
      id ? `${id.slice(0, 8)}****${id.slice(-4)}` : null;

    return new Response(
      JSON.stringify({
        transactionId: (row as { id: string }).id,
        providerTransactionId: maskId((row as { provider_transaction_id: string | null }).provider_transaction_id),
        status,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch {
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
