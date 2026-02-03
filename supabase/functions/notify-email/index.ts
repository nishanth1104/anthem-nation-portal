import { corsHeaders } from "../_shared/cors.ts";

interface EmailPayload {
  type: "payment_success" | "invoice_created" | "subscription_expiring" | "welcome" | "project_priority";
  email: string;
  plan?: string;
  amount?: number;
  invoiceNumber?: string;
  periodStart?: string;
  periodEnd?: string;
  customerName?: string;
  projectName?: string;
  projectId?: string;
}

// Email templates
const templates = {
  payment_success: (data: EmailPayload) => ({
    subject: `Payment Confirmed — ${getPlanDisplayName(data.plan)} Activated`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: black; color: white; padding: 40px; text-align: center; }
    .header h1 { margin: 0; font-size: 28px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; }
    .content { padding: 40px; }
    .amount { font-size: 48px; font-weight: 900; font-style: italic; margin: 20px 0; }
    .plan-badge { display: inline-block; background: black; color: white; padding: 8px 16px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; }
    .details { margin-top: 30px; border-top: 2px solid black; padding-top: 20px; }
    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
    .detail-label { color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
    .detail-value { font-weight: bold; }
    .cta { margin-top: 30px; }
    .cta a { display: inline-block; background: black; color: white; padding: 16px 32px; text-decoration: none; font-weight: bold; text-transform: uppercase; font-size: 12px; letter-spacing: 1px; }
    .footer { background: #f5f5f5; padding: 30px; text-align: center; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Anthem Agency</h1>
    </div>
    <div class="content">
      <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 2px; color: #666; margin-bottom: 10px;">Payment Confirmed</p>
      <div class="amount">$${data.amount?.toLocaleString()}</div>
      <span class="plan-badge">${getPlanDisplayName(data.plan)}</span>
      
      <div class="details">
        <div class="detail-row">
          <span class="detail-label">Plan</span>
          <span class="detail-value">${getPlanDisplayName(data.plan)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Billing Period</span>
          <span class="detail-value">Monthly</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Status</span>
          <span class="detail-value" style="color: green;">Active</span>
        </div>
      </div>
      
      <div class="cta">
        <a href="https://portal.anthem.agency/projects">Create Your First Project →</a>
      </div>
      
      <p style="margin-top: 30px; font-size: 14px; color: #666;">
        Your subscription is now active. You can start creating projects and submitting content for editing immediately.
      </p>
    </div>
    <div class="footer">
      <p>Anthem Agency · Video Production Services</p>
      <p style="margin-top: 10px;">Questions? Reply to this email or visit our portal.</p>
    </div>
  </div>
</body>
</html>
    `,
  }),

  invoice_created: (data: EmailPayload) => ({
    subject: `Invoice ${data.invoiceNumber} — $${data.amount}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: black; color: white; padding: 40px; text-align: center; }
    .header h1 { margin: 0; font-size: 28px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; }
    .content { padding: 40px; }
    .invoice-number { font-size: 12px; text-transform: uppercase; letter-spacing: 2px; color: #666; }
    .amount { font-size: 48px; font-weight: 900; font-style: italic; margin: 20px 0; }
    .status-paid { display: inline-block; background: #22c55e; color: white; padding: 8px 16px; font-size: 12px; font-weight: bold; text-transform: uppercase; }
    .details { margin-top: 30px; border: 2px solid black; }
    .details-header { background: black; color: white; padding: 15px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; }
    .details-row { display: flex; justify-content: space-between; padding: 15px; border-bottom: 1px solid #eee; }
    .cta { margin-top: 30px; }
    .cta a { display: inline-block; background: black; color: white; padding: 16px 32px; text-decoration: none; font-weight: bold; text-transform: uppercase; font-size: 12px; letter-spacing: 1px; }
    .footer { background: #f5f5f5; padding: 30px; text-align: center; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Anthem Agency</h1>
    </div>
    <div class="content">
      <p class="invoice-number">${data.invoiceNumber}</p>
      <div class="amount">$${data.amount?.toLocaleString()}</div>
      <span class="status-paid">Paid</span>
      
      <div class="details">
        <div class="details-header">Invoice Details</div>
        <div class="details-row">
          <span>Service</span>
          <span>${getPlanDisplayName(data.plan)} — Monthly</span>
        </div>
        <div class="details-row">
          <span>Period</span>
          <span>${formatDate(data.periodStart)} — ${formatDate(data.periodEnd)}</span>
        </div>
        <div class="details-row" style="border-bottom: none; font-weight: bold;">
          <span>Total</span>
          <span>$${data.amount?.toLocaleString()}</span>
        </div>
      </div>
      
      <div class="cta">
        <a href="https://portal.anthem.agency/invoices">View Invoice →</a>
      </div>
    </div>
    <div class="footer">
      <p>Anthem Agency · Video Production Services</p>
      <p style="margin-top: 10px;">This is an automated receipt for your records.</p>
    </div>
  </div>
</body>
</html>
    `,
  }),

  welcome: (data: EmailPayload) => ({
    subject: "Welcome to Anthem Agency",
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: black; color: white; padding: 60px 40px; text-align: center; }
    .header h1 { margin: 0; font-size: 36px; font-weight: 900; text-transform: uppercase; letter-spacing: 3px; }
    .content { padding: 40px; }
    .cta { margin-top: 30px; text-align: center; }
    .cta a { display: inline-block; background: black; color: white; padding: 16px 32px; text-decoration: none; font-weight: bold; text-transform: uppercase; font-size: 12px; letter-spacing: 1px; }
    .footer { background: #f5f5f5; padding: 30px; text-align: center; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Welcome</h1>
    </div>
    <div class="content">
      <h2 style="font-weight: 900;">You're in.</h2>
      <p style="font-size: 16px; line-height: 1.6; color: #333;">
        Your Anthem Agency account is ready. We help creators ship clips weekly — not when they feel like it.
      </p>
      <p style="font-size: 16px; line-height: 1.6; color: #333;">
        Choose a plan to get started, or create a free trial project to see how it works.
      </p>
      <div class="cta">
        <a href="https://portal.anthem.agency/subscription">View Plans →</a>
      </div>
    </div>
    <div class="footer">
      <p>Anthem Agency · Video Production Services</p>
    </div>
  </div>
</body>
</html>
    `,
  }),

  subscription_expiring: (data: EmailPayload) => ({
    subject: "Your subscription expires soon",
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: black; color: white; padding: 40px; text-align: center; }
    .header h1 { margin: 0; font-size: 28px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; }
    .content { padding: 40px; }
    .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; margin: 20px 0; }
    .cta { margin-top: 30px; }
    .cta a { display: inline-block; background: black; color: white; padding: 16px 32px; text-decoration: none; font-weight: bold; text-transform: uppercase; font-size: 12px; letter-spacing: 1px; }
    .footer { background: #f5f5f5; padding: 30px; text-align: center; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Anthem Agency</h1>
    </div>
    <div class="content">
      <h2 style="font-weight: 900;">Heads up</h2>
      <div class="warning">
        <p style="margin: 0; font-weight: bold;">Your ${getPlanDisplayName(data.plan)} subscription expires on ${formatDate(data.periodEnd)}.</p>
      </div>
      <p style="font-size: 16px; line-height: 1.6; color: #333;">
        Renew now to keep your projects running and avoid interruption to your content pipeline.
      </p>
      <div class="cta">
        <a href="https://portal.anthem.agency/subscription">Renew Subscription →</a>
      </div>
    </div>
    <div class="footer">
      <p>Anthem Agency · Video Production Services</p>
    </div>
  </div>
</body>
</html>
    `,
  }),

  project_priority: (data: EmailPayload) => ({
    subject: "Project marked Rush priority",
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: black; color: white; padding: 40px; text-align: center; }
    .header h1 { margin: 0; font-size: 28px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; }
    .content { padding: 40px; }
    .badge { display: inline-block; background: #7c3aed; color: white; padding: 8px 16px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; }
    .cta { margin-top: 30px; }
    .cta a { display: inline-block; background: black; color: white; padding: 16px 32px; text-decoration: none; font-weight: bold; text-transform: uppercase; font-size: 12px; letter-spacing: 1px; }
    .footer { background: #f5f5f5; padding: 30px; text-align: center; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Anthem Agency</h1>
    </div>
    <div class="content">
      <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 2px; color: #666; margin-bottom: 10px;">Priority Update</p>
      <span class="badge">RUSH</span>
      <h2 style="margin-top: 20px; font-weight: 900;">Your project is now Rush priority</h2>
      <p style="font-size: 16px; line-height: 1.6; color: #333;">
        ${data.projectName ? `Project: <strong>${data.projectName}</strong><br/>` : ""}
        Our team marked your project as Rush priority. You’ll see the Rush badge in your portal.
      </p>
      <div class="cta">
        <a href="${data.projectId ? `https://portal.anthem.agency/projects/${data.projectId}` : "https://portal.anthem.agency/projects"}">View Project →</a>
      </div>
    </div>
    <div class="footer">
      <p>Anthem Agency · Video Production Services</p>
    </div>
  </div>
</body>
</html>
    `,
  }),
};

function getPlanDisplayName(plan?: string): string {
  const names: Record<string, string> = {
    song: "Shorts Factory",
    tune: "Channel Ops",
    anthem: "Full Machine",
  };
  return names[plan || ""] || plan || "Subscription";
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

Deno.serve(async (req) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response("OK", { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    
    if (!resendApiKey) {
      console.warn("RESEND_API_KEY not configured - email will be logged but not sent");
    }

    const payload: EmailPayload = await req.json();
    console.log("Email notification request:", payload);

    if (!payload.email || !payload.type) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: email, type" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const template = templates[payload.type];
    if (!template) {
      return new Response(
        JSON.stringify({ error: `Unknown email type: ${payload.type}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const emailContent = template(payload);

    // Log the email content for debugging
    console.log(`Sending ${payload.type} email to ${payload.email}`);
    console.log("Subject:", emailContent.subject);

    // If Resend API key is configured, send the email
    if (resendApiKey) {
      const resendResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Anthem Agency <noreply@anthem.agency>",
          to: [payload.email],
          subject: emailContent.subject,
          html: emailContent.html,
        }),
      });

      const resendResult = await resendResponse.json();
      
      if (!resendResponse.ok) {
        console.error("Resend API error:", resendResult);
        return new Response(
          JSON.stringify({ success: false, error: "Failed to send email", details: resendResult }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      console.log("Email sent successfully:", resendResult);
      return new Response(
        JSON.stringify({ success: true, messageId: resendResult.id }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // No API key - just log and return success (for development)
    console.log("Email would be sent (no RESEND_API_KEY configured)");
    return new Response(
      JSON.stringify({ success: true, simulated: true }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Email notification error:", error);
    return new Response(
      JSON.stringify({ success: false, error: String(error) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
