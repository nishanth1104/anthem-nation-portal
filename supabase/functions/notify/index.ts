import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

type NotifyChannel = "in_app" | "email";

// Keep this open-ended so we don't break when adding new events.
type NotifyEvent = string;

type NotifyBody = {
  account_id: string;
  event_type: NotifyEvent;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  recipient_profile_ids?: string[];
  channels?: NotifyChannel[];
  // default behavior: notify only clients unless explicitly overridden
  recipient_scope?: "clients" | "all_profiles";
};

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export default Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // Two auth modes:
  // 1) Staff user JWT (client-side invoke) -> Authorization: Bearer <user JWT>
  // 2) Server-to-server secret (webhooks / internal) -> x-notify-secret: <NOTIFY_SECRET>
  const notifySecret = Deno.env.get("NOTIFY_SECRET") || "";
  const providedSecret = req.headers.get("x-notify-secret") || "";
  const isServerCall = !!notifySecret && providedSecret === notifySecret;

  const authHeader = req.headers.get("Authorization") ?? "";
  const hasBearer = authHeader.startsWith("Bearer ");

  const adminClient = createClient(supabaseUrl, serviceKey);
  const userClient = hasBearer
    ? createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } })
    : null;

  try {
    const payload = (await req.json()) as NotifyBody;
    const accountId = payload.account_id;
    if (!accountId) return json(400, { error: "Missing account_id" });
    if (!payload.title || !payload.body || !payload.event_type) {
      return json(400, { error: "Missing event_type, title, or body" });
    }

    // 1) AuthZ
    // - Server calls (webhooks/internal) are allowed when x-notify-secret matches NOTIFY_SECRET.
    // - Otherwise require a staff user JWT and enforce account match.
    if (!isServerCall) {
      if (!userClient || !hasBearer) return json(401, { error: "Missing Authorization" });

      const {
        data: { user },
        error: userErr,
      } = await userClient.auth.getUser(authHeader.replace("Bearer ", ""));
      if (userErr || !user) return json(401, { error: "Unauthorized" });

      const { data: callerProfile, error: callerProfileErr } = await userClient
        .from("profiles")
        .select("role, account_id")
        .eq("user_id", user.id)
        .single();

      if (callerProfileErr || !callerProfile) return json(403, { error: "Profile not found" });

      const role = (callerProfile as any).role ?? "client";
      const callerAccountId = (callerProfile as any).account_id ?? null;
      const isStaff = role === "admin" || role === "editor";
      if (!isStaff) return json(403, { error: "Staff only" });
      if (callerAccountId !== accountId) return json(403, { error: "Account mismatch" });
    }

    const channels: NotifyChannel[] =
      payload.channels && payload.channels.length > 0 ? payload.channels : ["in_app", "email"];
    const recipientScope = payload.recipient_scope ?? "clients";

    // 3) Determine recipients (profile IDs)
    let recipientProfileIds = payload.recipient_profile_ids?.filter(Boolean) ?? [];
    if (recipientProfileIds.length === 0) {
      let q = adminClient.from("profiles").select("id").eq("account_id", accountId);
      if (recipientScope === "clients") q = q.eq("role", "client");
      q = q.eq("email_notifications", true);

      const { data: profs, error: profErr } = await q;
      if (profErr) return json(500, { error: profErr.message });
      recipientProfileIds = (profs ?? []).map((p: any) => p.id);
    }

    if (recipientProfileIds.length === 0) {
      return json(200, { ok: true, skipped: "no_recipients" });
    }

    // 4) Fetch recipient user IDs + email
    const { data: recipientProfiles, error: rpErr } = await adminClient
      .from("profiles")
      .select("id, user_id, email, email_notifications")
      .in("id", recipientProfileIds);
    if (rpErr) return json(500, { error: rpErr.message });

    const byProfileId = new Map(
      (recipientProfiles ?? []).map((p: any) => [
        p.id as string,
        { userId: p.user_id as string, email: p.email as string | null, emailNotifications: !!p.email_notifications },
      ])
    );

    // 5) Insert notifications (one per recipient user_id)
    const notificationRows = recipientProfileIds
      .map((pid) => byProfileId.get(pid))
      .filter(Boolean)
      .map((r) => ({
        user_id: (r as any).userId,
        type: payload.event_type,
        title: payload.title,
        message: payload.body,
        metadata: {
          ...(payload.data ?? {}),
          account_id: accountId,
        },
      }));

    const { data: created, error: nErr } = await adminClient
      .from("notifications")
      .insert(notificationRows as any)
      .select("id, user_id");
    if (nErr) return json(500, { error: nErr.message });

    // 6) Insert deliveries (one per notification per channel)
    // We need recipient_profile_id; derive from user_id mapping
    const profileIdByUserId = new Map(
      (recipientProfiles ?? []).map((p: any) => [p.user_id as string, p.id as string])
    );

    const deliveries: any[] = [];
    for (const notif of created ?? []) {
      const recipientProfileId = profileIdByUserId.get((notif as any).user_id);
      if (!recipientProfileId) continue;

      for (const ch of channels) {
        if (ch === "in_app") {
          deliveries.push({
            notification_id: (notif as any).id,
            channel: "in_app",
            recipient_profile_id: recipientProfileId,
            recipient_email: null,
            status: "sent",
            sent_at: new Date().toISOString(),
          });
        } else {
          const rec = byProfileId.get(recipientProfileId);
          const email = (rec as any)?.email ?? null;
          const emailNotifications = (rec as any)?.emailNotifications ?? false;

          deliveries.push({
            notification_id: (notif as any).id,
            channel: "email",
            recipient_profile_id: recipientProfileId,
            recipient_email: email,
            status: email && emailNotifications ? "pending" : "skipped",
            last_error: email && emailNotifications ? null : "no_email_or_email_notifications_disabled",
          });
        }
      }
    }

    if (deliveries.length > 0) {
      const { error: dErr } = await adminClient.from("notification_deliveries").insert(deliveries as any);
      if (dErr) return json(500, { error: dErr.message });
    }

    return json(200, {
      ok: true,
      notifications: (created ?? []).length,
      deliveries: deliveries.length,
      channels,
    });
  } catch (e) {
    return json(500, { error: e instanceof Error ? e.message : String(e) });
  }
});

