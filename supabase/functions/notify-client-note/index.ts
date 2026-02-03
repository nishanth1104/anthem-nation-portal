import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const NOTIFICATION_EMAIL = "communications@theagsm.com";

interface ClientNotePayload {
    to?: string;
    projectName: string;
    clientName: string;
    noteContent: string;
    projectId: string;
}

serve(async (req) => {
    // Handle CORS preflight
    if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    try {
        const payload: ClientNotePayload = await req.json();
        const { projectName, clientName, noteContent, projectId, to } = payload;

        const recipientEmail = to || NOTIFICATION_EMAIL;

        // Validate required fields
        if (!projectName || !clientName || !noteContent || !projectId) {
            return new Response(
                JSON.stringify({ error: "Missing required fields" }),
                {
                    status: 400,
                    headers: { ...corsHeaders, "Content-Type": "application/json" },
                }
            );
        }

        // Build email content
        const subject = `[Anthem] New note from ${clientName} on ${projectName}`;
        const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>New Client Note</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f4f4f5;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f5; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                        <td style="background-color: #18181b; padding: 24px 32px;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 20px; font-weight: 600; letter-spacing: -0.5px;">
                                ANTHEM AGENCY
                            </h1>
                        </td>
                    </tr>
                    
                    <!-- Content -->
                    <tr>
                        <td style="padding: 32px;">
                            <p style="margin: 0 0 8px 0; font-size: 12px; color: #71717a; text-transform: uppercase; letter-spacing: 0.5px;">
                                New Client Note
                            </p>
                            <h2 style="margin: 0 0 24px 0; font-size: 24px; color: #18181b; font-weight: 600;">
                                ${projectName}
                            </h2>
                            
                            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
                                <tr>
                                    <td style="padding: 16px; background-color: #f4f4f5; border-radius: 8px;">
                                        <p style="margin: 0 0 8px 0; font-size: 12px; color: #71717a; text-transform: uppercase; letter-spacing: 0.5px;">
                                            From
                                        </p>
                                        <p style="margin: 0; font-size: 16px; color: #18181b; font-weight: 500;">
                                            ${clientName}
                                        </p>
                                    </td>
                                </tr>
                            </table>
                            
                            <div style="padding: 20px; background-color: #eff6ff; border-left: 4px solid #3b82f6; border-radius: 0 8px 8px 0; margin-bottom: 24px;">
                                <p style="margin: 0; font-size: 15px; color: #1e3a5f; line-height: 1.6; white-space: pre-wrap;">
                                    ${noteContent}
                                </p>
                            </div>
                            
                            <a href="https://portal.anthemnation.com/editor/projects?project=${projectId}" style="display: inline-block; padding: 12px 24px; background-color: #18181b; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 500; border-radius: 6px;">
                                View Project
                            </a>
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="padding: 24px 32px; background-color: #f4f4f5; border-top: 1px solid #e4e4e7;">
                            <p style="margin: 0; font-size: 12px; color: #71717a; text-align: center;">
                                This is an automated notification from Anthem Nation Portal.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
        `.trim();

        const textContent = `
New Client Note - ${projectName}

From: ${clientName}

Message:
${noteContent}

---
View project: https://portal.anthemnation.com/editor/projects?project=${projectId}

This is an automated notification from Anthem Nation Portal.
        `.trim();

        // Send email via Resend
        if (RESEND_API_KEY) {
            const emailResponse = await fetch("https://api.resend.com/emails", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${RESEND_API_KEY}`,
                },
                body: JSON.stringify({
                    from: "Anthem Portal <noreply@anthemnation.com>",
                    to: [recipientEmail],
                    subject,
                    html: htmlContent,
                    text: textContent,
                }),
            });

            if (!emailResponse.ok) {
                const errorData = await emailResponse.text();
                console.error("Resend API error:", errorData);
                return new Response(
                    JSON.stringify({ error: "Failed to send email", details: errorData }),
                    {
                        status: 500,
                        headers: { ...corsHeaders, "Content-Type": "application/json" },
                    }
                );
            }

            const result = await emailResponse.json();
            console.log("Email sent successfully:", result);

            return new Response(
                JSON.stringify({ success: true, messageId: result.id }),
                {
                    status: 200,
                    headers: { ...corsHeaders, "Content-Type": "application/json" },
                }
            );
        } else {
            // No API key - log for development
            console.log("RESEND_API_KEY not set. Would send email to:", recipientEmail);
            console.log("Subject:", subject);
            console.log("Content:", textContent);

            return new Response(
                JSON.stringify({ 
                    success: true, 
                    message: "Email logged (no API key configured)",
                    wouldSendTo: recipientEmail,
                }),
                {
                    status: 200,
                    headers: { ...corsHeaders, "Content-Type": "application/json" },
                }
            );
        }
    } catch (error) {
        console.error("Error processing request:", error);
        return new Response(
            JSON.stringify({ error: "Internal server error", details: error.message }),
            {
                status: 500,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
        );
    }
});
