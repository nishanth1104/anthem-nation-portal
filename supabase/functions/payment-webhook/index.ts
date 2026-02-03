import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { crypto } from "https://deno.land/std@0.208.0/crypto/mod.ts";
import { encodeHex } from "https://deno.land/std@0.208.0/encoding/hex.ts";

// Verify webhook signature from payment processor
async function verifySignature(
    body: string,
    signature: string | null,
    timestamp: string | null,
    webhookId: string | null,
    secret: string
): Promise<boolean> {
    if (!signature || !timestamp || !webhookId) {
        console.log("Missing signature headers, skipping verification");
        return true; // Allow requests without signature (for testing/legacy)
    }

    try {
        const signedPayload = `${webhookId}.${timestamp}.${body}`;
        const encoder = new TextEncoder();
        const key = await crypto.subtle.importKey(
            "raw",
            encoder.encode(secret),
            { name: "HMAC", hash: "SHA-256" },
            false,
            ["sign"]
        );
        const signatureBytes = await crypto.subtle.sign("HMAC", key, encoder.encode(signedPayload));
        const expectedSignature = encodeHex(new Uint8Array(signatureBytes));
        
        // Signature might be prefixed with version (e.g., "v1,signature")
        const providedSig = signature.includes(",") ? signature.split(",")[1] : signature;
        
        const isValid = expectedSignature === providedSig.toLowerCase();
        if (!isValid) {
            console.warn("Signature mismatch:", { expected: expectedSignature, provided: providedSig });
        }
        return isValid;
    } catch (e) {
        console.error("Signature verification error:", e);
        return false;
    }
}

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
        const webhookSecret = Deno.env.get("WEBHOOK_VERIFIER_TOKEN") || "";
        const supabase = createClient(supabaseUrl, supabaseServiceKey);

        const rawBody = await req.text();
        // SECURITY: never log raw webhook bodies (may include sensitive fields).
        console.log(`Raw body received (length: ${rawBody.length})`);

        // Verify webhook signature if secret is configured
        if (webhookSecret) {
            const signature = req.headers.get("webhook-signature");
            const timestamp = req.headers.get("webhook-timestamp");
            const webhookId = req.headers.get("webhook-id");
            
            const isValid = await verifySignature(rawBody, signature, timestamp, webhookId, webhookSecret);
            if (!isValid && signature) {
                console.error("Invalid webhook signature - rejecting request");
                return new Response("Invalid signature", { status: 401, headers: corsHeaders });
            }
        }

        let payload: any = {};
        try {
            payload = JSON.parse(rawBody);
            console.log("Detected JSON payload");
        } catch {
            const params = new URLSearchParams(rawBody);
            payload = Object.fromEntries(params.entries());
            console.log("Detected Form payload");
        }

        // SECURITY: avoid logging full payload; log a minimal summary only.

        const transactionId = payload.transactionId || payload.transaction_id || payload.noticeId;
        const status = (payload.status || payload.responseMessage || "").toUpperCase();
        const customerEmail = payload.customerCode || payload.customer_email || payload.email;
        const amount = parseFloat(payload.amount || payload.totalAmount || "0");
        const last4 = payload.cardNumber ? payload.cardNumber.slice(-4) : (payload.card_number_last4 || "");
        const cardType = payload.cardType || payload.card_type || "Credit Card";
        const providedAccountId = payload.accountId || payload.account_id;
        const providedUserId = payload.userId || payload.user_id;

        console.log(`Processing: TXID=${transactionId}, Status=${status}, Email=${customerEmail}, Amount=${amount}`);

        // We can proceed with either (email) OR explicit (accountId/userId) in newer mock flows.
        if (!transactionId || (!customerEmail && !providedAccountId)) {
            console.log("Incomplete data received, returning OK early.");
            return new Response("OK", { headers: { ...corsHeaders, "Content-Type": "text/plain" } });
        }

        if (status === "APPROVED" || status === "SUCCESS" || status === "APPROVED TRANSACTION") {
            // Resolve target user/account.
            // Preferred path (for mock/dev): explicit accountId/userId supplied by client.
            let resolvedUserId: string | null = providedUserId || null;
            let resolvedAccountId: string | null = providedAccountId || null;

            if (!resolvedAccountId) {
                // Fallback: look up by email. Schema varies across migrations, so we try a couple patterns.
                if (customerEmail) {
                    console.log(`Searching for profile/account by email: ${customerEmail}`);
                    try {
                        // Newer app schema (common): profiles has an email column
                        const { data: profile, error: profileError } = await supabase
                            .from("profiles")
                            .select("user_id, account_id")
                            .eq("email", customerEmail)
                            .single();
                        if (!profileError && profile) {
                            resolvedUserId = resolvedUserId || profile.user_id;
                            resolvedAccountId = profile.account_id;
                            console.log(`Resolved via profiles.email: user_id=${resolvedUserId}, account_id=${resolvedAccountId}`);
                        }
                    } catch (e) {
                        console.warn("profiles.email lookup failed (schema mismatch likely):", e);
                    }

                    if (!resolvedAccountId) {
                        // Next fallback: accounts has email; map account -> profile
                        try {
                            const { data: acct, error: acctError } = await supabase
                                .from("accounts")
                                .select("id")
                                .eq("email", customerEmail)
                                .single();
                            if (!acctError && acct?.id) {
                                resolvedAccountId = acct.id;
                                console.log(`Resolved via accounts.email: account_id=${resolvedAccountId}`);
                            }
                        } catch (e) {
                            console.warn("accounts.email lookup failed:", e);
                        }

                        if (resolvedAccountId && !resolvedUserId) {
                            try {
                                const { data: prof2, error: prof2Error } = await supabase
                                    .from("profiles")
                                    .select("user_id")
                                    .eq("account_id", resolvedAccountId)
                                    .limit(1)
                                    .maybeSingle();
                                if (!prof2Error && prof2?.user_id) {
                                    resolvedUserId = prof2.user_id;
                                }
                            } catch (e) {
                                console.warn("profiles lookup by account_id failed:", e);
                            }
                        }
                    }
                }
            }

            if (!resolvedAccountId) {
                console.warn("Could not resolve account_id for payment webhook; skipping activation.");
                return new Response("OK", { headers: { ...corsHeaders, "Content-Type": "text/plain" } });
            }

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
            const periodStart = new Date().toISOString();
            const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

            const { error: subUpsertError } = await supabase.from("subscriptions").upsert({
                account_id: resolvedAccountId,
                plan,
                status: "active",
                current_period_start: periodStart,
                current_period_end: periodEnd,
                price_monthly: amount,
                provider: "payment_processor",
                helcim_subscription_id: transactionId,
            }, { onConflict: "account_id" });

            // If upsert fails (commonly due to missing UNIQUE constraint for onConflict),
            // fallback to update-then-insert.
            if (subUpsertError) {
                console.warn("Subscription upsert failed, falling back to update/insert:", subUpsertError);
                const { data: updatedRows, error: updateErr } = await supabase
                    .from("subscriptions")
                    .update({
                        plan,
                        status: "active",
                        current_period_start: periodStart,
                        current_period_end: periodEnd,
                        price_monthly: amount,
                        provider: "payment_processor",
                        helcim_subscription_id: transactionId,
                    })
                    .eq("account_id", resolvedAccountId)
                    .select("id");

                if (updateErr) {
                    console.error("Subscription update fallback failed:", updateErr);
                }

                if (!updateErr && (!updatedRows || updatedRows.length === 0)) {
                    const { error: insertErr } = await supabase.from("subscriptions").insert({
                        account_id: resolvedAccountId,
                        plan,
                        status: "active",
                        current_period_start: periodStart,
                        current_period_end: periodEnd,
                        price_monthly: amount,
                        provider: "payment_processor",
                        helcim_subscription_id: transactionId,
                    } as any);
                    if (insertErr) console.error("Subscription insert fallback failed:", insertErr);
                }
            }

            // Keep accounts.plan in sync (some UI surfaces read from accounts table)
            try {
                const { error: acctErr } = await supabase
                    .from("accounts")
                    .update({ plan })
                    .eq("id", resolvedAccountId);
                if (acctErr) console.warn("Failed to update accounts.plan:", acctErr);
            } catch (e) {
                console.warn("accounts plan sync failed:", e);
            }

            // 2. Create actual Invoice record with card details
            const invoiceNumber = `INV-${Date.now().toString().slice(-6)}-${transactionId.toString().slice(-4)}`;
            const { data: invoice, error: invoiceError } = await supabase.from("invoices").insert({
                account_id: resolvedAccountId,
                invoice_number: invoiceNumber,
                period_start: periodStart,
                period_end: periodEnd,
                due_date: new Date().toISOString(),
                subtotal: amount,
                taxes: 0,
                total: amount,
                status: "paid",
                paid_at: new Date().toISOString(),
                helcim_transaction_id: transactionId,
                card_type: cardType,
                card_last4: last4,
                payment_method: "card",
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

            // 4. Log transaction for history/debugging
            // SECURITY: Never store raw card details or tokens. Redact payload before storing.
            try {
                const safePayload = (() => {
                    const copy: Record<string, unknown> = { ...(payload || {}) };
                    const redactKeys = [
                        "cardToken",
                        "card_token",
                        "token",
                        "secretKey",
                        "secret_key",
                        "apiKey",
                        "api_key",
                        "authorization",
                        "cardNumber",
                        "card_number",
                        "cardData",
                    ];
                    for (const k of redactKeys) {
                        if (k in copy) copy[k] = "[REDACTED]";
                    }
                    // Preserve last4/type explicitly (already used above)
                    copy.cardType = cardType;
                    copy.cardLast4 = last4;
                    return copy;
                })();

                if (resolvedUserId) {
                    await supabase.from("billing_transactions").insert({
                        user_id: resolvedUserId,
                        provider_transaction_id: transactionId,
                        amount_cents: Math.round(amount * 100),
                        currency: payload.currency || "USD",
                        status: "succeeded",
                        raw_response_json: safePayload,
                    });
                }
            } catch (e) {
                console.warn("billing_transactions table might be missing or have different schema:", e);
            }

            // 5. Create in-app notification (triggers real-time update)
            // 5. Enqueue notification + deliveries via notify()
            // This replaces relay + direct email sending. Email is sent by notification-worker.
            try {
                const notifySecret = Deno.env.get("NOTIFY_SECRET") || "";
                if (!notifySecret) {
                    console.warn("NOTIFY_SECRET not set; skipping notify enqueue");
                } else if (resolvedAccountId) {
                    const resp = await fetch(`${supabaseUrl}/functions/v1/notify`, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "x-notify-secret": notifySecret,
                        },
                        body: JSON.stringify({
                            account_id: resolvedAccountId,
                            event_type: "payment_success",
                            title: "Subscription Activated",
                            body: `Your ${planName} is now active. You can create projects and submit content.`,
                            data: {
                                plan,
                                amount,
                                transactionId,
                                invoiceNumber: invoice?.invoice_number,
                                cardType,
                                cardLast4: last4,
                            },
                            recipient_scope: "clients",
                            channels: ["in_app", "email"],
                        }),
                    });
                    if (!resp.ok) {
                        const txt = await resp.text();
                        console.warn("notify enqueue failed:", resp.status, txt);
                    }
                }
            } catch (e) {
                console.warn("Failed to enqueue notify:", e);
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
