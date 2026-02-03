import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

type DeliveryRow = {
  id: string;
  recipient_email: string | null;
  attempts: number;
  notification: {
    id: string;
    type: string;
    title: string;
    message: string | null;
    metadata: Record<string, unknown> | null;
  } | null;
};

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// Minimal brutalist template (safe)
function renderEmail(notif: NonNullable<DeliveryRow["notification"]>) {
  const subject = notif.title || "Update";
  const body = notif.message || "";
  const html = `
    <div style="font-family:Helvetica, Arial, sans-serif; border:3px solid #000; padding:18px; max-width:680px;">
      <div style="font-weight:900; font-size:20px; text-transform:uppercase;">${escapeHtml(subject)}</div>
      <div style="height:10px; border-top:3px solid #000; margin:14px 0;"></div>
      <div style="font-size:14px; line-height:20px; white-space:pre-wrap;">${escapeHtml(body)}</div>
    </div>
  `;
  return { subject, html };
}

function escapeHtml(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function sendResend(to: string, subject: string, html: string) {
  const apiKey = Deno.env.get("RESEND_API_KEY") ?? "";
  if (!apiKey) {
    // Dev mode: treat as success (but don't send)
    return { simulated: true };
  }

  const from = Deno.env.get("RESEND_FROM") || "Anthem Agency <billing@anthemagency.com>";
  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });

  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`Resend error: ${resp.status} ${txt}`);
  }
  return await resp.json();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  // Optional shared secret to protect this worker when verify_jwt is disabled.
  const expected = Deno.env.get("NOTIFICATION_WORKER_SECRET") || "";
  const provided = req.headers.get("x-worker-secret") || "";
  if (expected && provided !== expected) return json(401, { error: "Unauthorized" });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const { data, error } = await supabase
      .from("notification_deliveries")
      .select(
        `
        id,
        recipient_email,
        attempts,
        notification:notification_id (
          id,
          type,
          title,
          message,
          metadata
        )
      `
      )
      .eq("channel", "email")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(25);

    if (error) return json(500, { error: error.message });

    const deliveries = (data ?? []) as unknown as DeliveryRow[];
    let sent = 0;
    let failed = 0;
    let skipped = 0;

    for (const d of deliveries) {
      if (!d.recipient_email || !d.notification) {
        await supabase
          .from("notification_deliveries")
          .update({ status: "skipped", last_error: "missing_email_or_notification" })
          .eq("id", d.id);
        skipped++;
        continue;
      }

      try {
        const { subject, html } = renderEmail(d.notification);
        await sendResend(d.recipient_email, subject, html);

        await supabase
          .from("notification_deliveries")
          .update({
            status: "sent",
            sent_at: new Date().toISOString(),
            attempts: (d.attempts ?? 0) + 1,
            last_error: null,
          })
          .eq("id", d.id);

        sent++;
      } catch (e) {
        const nextAttempts = (d.attempts ?? 0) + 1;
        const hardFail = nextAttempts >= 3;
        await supabase
          .from("notification_deliveries")
          .update({
            status: hardFail ? "failed" : "pending",
            attempts: nextAttempts,
            last_error: e instanceof Error ? e.message : String(e),
          })
          .eq("id", d.id);
        failed++;
      }
    }

    return json(200, { ok: true, processed: deliveries.length, sent, failed, skipped });
  } catch (e) {
    return json(500, { error: e instanceof Error ? e.message : String(e) });
  }
});

