import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    try {
        const supabaseClient = createClient(
            Deno.env.get("SUPABASE_URL") ?? "",
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
        );

        // Extract payload from the request
        const body = await req.json();
        const event = body.event;
        const payload = body.payload;

        if (!event || !payload) {
            console.error("Relay Dispatcher: Missing 'event' or 'payload'", body);
            return new Response(JSON.stringify({ error: "Missing event or payload" }), {
                status: 400,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
        }

        // Fetch active webhooks for this event type
        const { data: webhooks, error: webhookError } = await supabaseClient
            .from("webhooks")
            .select("url")
            .eq("event_type", event)
            .eq("is_active", true);

        if (webhookError) {
            console.error("Relay Dispatcher: Error fetching webhooks", webhookError);
            throw webhookError;
        }

        if (!webhooks || webhooks.length === 0) {
            console.log(`Relay Dispatcher: No active webhooks found for event '${event}'`);
            return new Response(JSON.stringify({ message: "No active webhooks found" }), {
                status: 200,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
        }

        // Dispatch to all active endpoints
        console.log(`Relay Dispatcher: Dispatching '${event}' to ${webhooks.length} endpoints`);

        const results = await Promise.allSettled(
            webhooks.map(async (webhook) => {
                try {
                    const response = await fetch(webhook.url, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            event,
                            payload,
                            timestamp: new Date().toISOString(),
                            source: "anthem-nation-dispatcher"
                        }),
                    });
                    return { url: webhook.url, status: response.status, ok: response.ok };
                } catch (e) {
                    console.error(`Relay Dispatcher: Failed to send to ${webhook.url}`, e);
                    throw e;
                }
            })
        );

        return new Response(JSON.stringify({
            message: "Dispatch complete",
            results
        }), {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
        });

    } catch (error: any) {
        console.error("Relay Dispatcher: Critical error", error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
});
