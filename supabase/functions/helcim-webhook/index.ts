import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req) => {
    const url = new URL(req.url);
    console.log(`Webhook/Approval request: ${req.method} ${url.pathname}`);

    // Always handle CORS/Preflight and GET
    if (req.method === "OPTIONS" || req.method === "GET") {
        return new Response("OK", {
            headers: { ...corsHeaders, "Content-Type": "text/plain" }
        });
    }

    try {
        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
        const supabase = createClient(supabaseUrl, supabaseServiceKey);

        const rawBody = await req.text();
        console.log(`Raw body received (length: ${rawBody.length}):`, rawBody);

        let payload: any = {};
        try {
            payload = JSON.parse(rawBody);
            console.log("Detected JSON payload");
        } catch {
            const params = new URLSearchParams(rawBody);
            payload = Object.fromEntries(params.entries());
            console.log("Detected Form payload");
        }

        console.log("Final payload data:", JSON.stringify(payload, null, 2));

        const transactionId = payload.transactionId || payload.transaction_id || payload.noticeId;
        const status = (payload.status || payload.responseMessage || "").toUpperCase();
        const customerEmail = payload.customerCode || payload.customer_email || payload.email;
        const amount = parseFloat(payload.amount || payload.totalAmount || "0");
        const cardToken = payload.cardToken || payload.card_token;
        const last4 = payload.cardNumber ? payload.cardNumber.slice(-4) : (payload.card_number_last4 || "");
        const cardType = payload.cardType || payload.card_type || "Credit Card";

        console.log(`Processing: TXID=${transactionId}, Status=${status}, Email=${customerEmail}, Amount=${amount}`);

        if (!transactionId || !customerEmail) {
            console.log("Incomplete data received, returning OK early.");
            return new Response("OK", { headers: { ...corsHeaders, "Content-Type": "text/plain" } });
        }

        if (status === "APPROVED" || status === "SUCCESS" || status === "APPROVED TRANSACTION") {
            console.log(`Searching for profile with email: ${customerEmail}`);
            // Find user by email
            const { data: profile, error: profileError } = await supabase
                .from("profiles")
                .select("user_id, account_id")
                .eq("email", customerEmail)
                .single();

            if (profileError || !profile) {
                console.warn(`No profile found for email: ${customerEmail}. Error:`, profileError);
                return new Response("OK", { headers: { ...corsHeaders, "Content-Type": "text/plain" } });
            }
            console.log(`Found profile: user_id=${profile.user_id}, account_id=${profile.account_id}`);

            // Determine plan based on amount
            let plan: "song" | "tune" | "anthem" = "song";
            let planName = "Song Plan";
            if (amount >= 2400) {
                plan = "anthem";
                planName = "Anthem Plan";
            } else if (amount >= 1200) {
                plan = "tune";
                planName = "Tune Plan";
            }

            // 1. Update subscription
            await supabase.from("subscriptions").upsert({
                account_id: profile.account_id,
                plan,
                status: "active",
                current_period_start: new Date().toISOString(),
                current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                price_monthly: amount,
                provider: "helcim",
                helcim_subscription_id: transactionId,
            }, { onConflict: "account_id" });

            // 2. Create actual Invoice record
            const invoiceNumber = `INV-${Date.now().toString().slice(-6)}-${transactionId.toString().slice(-4)}`;
            const { data: invoice, error: invoiceError } = await supabase.from("invoices").insert({
                account_id: profile.account_id,
                invoice_number: invoiceNumber,
                period_start: new Date().toISOString(),
                period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                due_date: new Date().toISOString(),
                subtotal: amount,
                taxes: 0,
                total: amount,
                status: "paid",
                paid_at: new Date().toISOString(),
                helcim_transaction_id: transactionId,
            }).select().single();

            if (invoiceError) console.error("Invoice creation error:", invoiceError);

            // 3. Create Invoice Line Item
            if (invoice) {
                await supabase.from("invoice_line_items").insert({
                    invoice_id: invoice.id,
                    label: `Anthem Agency — ${planName}`,
                    notes: `Monthly recurring subscription. Paid via ${cardType} ending in ${last4}.`,
                    qty: 1,
                    unit_price: amount,
                    amount: amount
                });
            }

            // 4. Log raw transaction for history/debugging
            // Note: We use the existing table structure but check if it exists first
            try {
                await supabase.from("billing_transactions").insert({
                    user_id: profile.user_id,
                    provider_transaction_id: transactionId,
                    amount_cents: Math.round(amount * 100),
                    currency: payload.currency || "USD",
                    status: "succeeded",
                    raw_response_json: payload,
                });
            } catch (e) {
                console.warn("billing_transactions table might be missing or have different schema:", e);
            }


            console.log(`✅ Fully registered ${plan} for ${customerEmail}`);
        }

        return new Response(JSON.stringify({ success: true, message: "Payment processed successfully" }), {
            status: 200,
            headers: {
                ...corsHeaders,
                "Content-Type": "application/json"
            }
        });

    } catch (error) {
        console.error("Global webhook error handler:", error);
        return new Response(JSON.stringify({ success: false, error: String(error) }), {
            status: 500,
            headers: {
                ...corsHeaders,
                "Content-Type": "application/json"
            }
        });
    }
});
