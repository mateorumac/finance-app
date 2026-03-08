import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';

// ─── Types ────────────────────────────────────────────────────────────────────

interface AttachmentMeta {
  path: string;
  name: string;
  type: string;
  size: number;
}

interface SupportRequest {
  id: string;
  user_id: string;
  reason: string;
  message: string;
  attachments: AttachmentMeta[] | null;
  status: string;
  created_at: string;
}

interface WebhookPayload {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  table: string;
  record: SupportRequest;
  schema: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildEmailHtml(req: SupportRequest): string {
  const attachments = req.attachments ?? [];
  const attachmentLines = attachments.length > 0
    ? attachments.map(a => `  • ${a.path} (${a.name}, ${a.type}, ${a.size} bytes)`).join('\n')
    : '  None';

  return `
<h2>New Easeful Support Request</h2>
<table cellpadding="6" style="border-collapse:collapse;font-family:sans-serif;font-size:14px;">
  <tr><td><strong>ID</strong></td><td>${req.id}</td></tr>
  <tr><td><strong>User ID</strong></td><td>${req.user_id}</td></tr>
  <tr><td><strong>Reason</strong></td><td>${req.reason}</td></tr>
  <tr><td><strong>Created</strong></td><td>${req.created_at}</td></tr>
</table>

<h3>Message</h3>
<p style="white-space:pre-wrap;font-family:sans-serif;font-size:14px;">${req.message}</p>

<h3>Attachments (${attachments.length})</h3>
<pre style="font-size:13px;background:#f4f4f4;padding:10px;border-radius:4px;">${attachmentLines}</pre>
  `.trim();
}

// ─── Handler ──────────────────────────────────────────────────────────────────

serve(async (req: Request) => {
  // Only accept POST
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  // Read env vars
  const resendApiKey = Deno.env.get('RESEND_API_KEY');
  const toEmail = Deno.env.get('SUPPORT_TO_EMAIL');
  const fromEmail = Deno.env.get('SUPPORT_FROM_EMAIL');

  if (!resendApiKey || !toEmail || !fromEmail) {
    console.error('Missing required env vars: RESEND_API_KEY, SUPPORT_TO_EMAIL, SUPPORT_FROM_EMAIL');
    return new Response('Server misconfiguration', { status: 500 });
  }

  // Parse payload
  let payload: WebhookPayload;
  try {
    payload = await req.json();
  } catch {
    console.error('Failed to parse request body');
    return new Response('Invalid JSON', { status: 400 });
  }

  // Only handle INSERT events on support_requests
  if (payload.type !== 'INSERT' || payload.table !== 'support_requests') {
    return new Response('Ignored', { status: 200 });
  }

  const record = payload.record;
  if (!record?.id || !record?.user_id || !record?.reason || !record?.message) {
    console.error('Incomplete record in payload:', record);
    return new Response('Invalid payload', { status: 400 });
  }

  // Send email via Resend
  const emailRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      subject: `New Easeful support request: ${record.reason}`,
      html: buildEmailHtml(record),
    }),
  });

  if (!emailRes.ok) {
    const body = await emailRes.text();
    console.error(`Resend error ${emailRes.status}:`, body);
    return new Response('Failed to send email', { status: 502 });
  }

  console.log(`Support notification sent for request ${record.id}`);
  return new Response('OK', { status: 200 });
});
