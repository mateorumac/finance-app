import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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

interface Profile {
  id: string;
  email: string | null;
  display_name: string | null;
  plan: string | null;
  language: string | null;
  currency: string | null;
}

interface WebhookPayload {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  table: string;
  record: SupportRequest;
  schema: string;
}

interface AttachmentLink {
  name: string;
  url: string;
  size: number;
}

// ─── Env ──────────────────────────────────────────────────────────────────────

function getEnv(): {
  resendApiKey: string;
  toEmail: string;
  fromEmail: string;
  supabaseUrl: string;
  serviceRoleKey: string;
} {
  const resendApiKey = Deno.env.get('RESEND_API_KEY');
  const toEmail = Deno.env.get('SUPPORT_TO_EMAIL');
  const fromEmail = Deno.env.get('SUPPORT_FROM_EMAIL');
  const supabaseUrl = Deno.env.get('APP_SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('APP_SUPABASE_SERVICE_ROLE_KEY');

  if (!resendApiKey || !toEmail || !fromEmail || !supabaseUrl || !serviceRoleKey) {
    throw new Error('Missing required env vars: RESEND_API_KEY, SUPPORT_TO_EMAIL, SUPPORT_FROM_EMAIL, APP_SUPABASE_URL, APP_SUPABASE_SERVICE_ROLE_KEY');
  }

  return { resendApiKey, toEmail, fromEmail, supabaseUrl, serviceRoleKey };
}

// ─── Profile lookup ───────────────────────────────────────────────────────────

async function fetchProfile(
  supabase: ReturnType<typeof createClient>,
  userId: string,
): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, display_name, plan, language, currency')
    .eq('id', userId)
    .single();

  if (error) {
    console.error(`[notify] profile lookup failed for ${userId}:`, error.message);
    return null;
  }

  return data as Profile;
}

// ─── Signed URLs ──────────────────────────────────────────────────────────────

const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 3; // 3 days

async function buildAttachmentLinks(
  supabase: ReturnType<typeof createClient>,
  attachments: AttachmentMeta[],
): Promise<AttachmentLink[]> {
  const results: AttachmentLink[] = [];

  for (const att of attachments) {
    const { data, error } = await supabase.storage
      .from('support-attachments')
      .createSignedUrl(att.path, SIGNED_URL_TTL_SECONDS);

    if (error || !data?.signedUrl) {
      console.error(`[notify] signed URL failed for "${att.path}":`, error?.message ?? 'no URL returned');
      // Still include the attachment name in the email without a link
      results.push({ name: att.name, url: '', size: att.size });
    } else {
      results.push({ name: att.name, url: data.signedUrl, size: att.size });
    }
  }

  return results;
}

// ─── Email builders ───────────────────────────────────────────────────────────

function buildSubject(record: SupportRequest, profile: Profile | null): string {
  const label = record.reason
    .replace(/_/g, ' ')
    .replace(/^\w/, c => c.toUpperCase());
  const identity = profile?.email ?? record.user_id;
  return `[Easeful Support] ${label} — ${identity}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function buildHtml(
  record: SupportRequest,
  profile: Profile | null,
  attachmentLinks: AttachmentLink[],
): string {
  const name = profile?.display_name ?? '—';
  const email = profile?.email ?? '—';
  const plan = profile?.plan ?? '—';
  const language = profile?.language ?? '—';
  const currency = profile?.currency ?? '—';

  const attachmentRows = attachmentLinks.length > 0
    ? attachmentLinks.map(a =>
        a.url
          ? `<li><a href="${a.url}" style="color:#8b7cf7;">${esc(a.name)}</a> <span style="color:#888;">(${formatBytes(a.size)})</span></li>`
          : `<li>${esc(a.name)} <span style="color:#888;">(${formatBytes(a.size)}, link unavailable)</span></li>`
      ).join('\n')
    : '<li style="color:#888;">No attachments</li>';

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f6f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f6f6f9;padding:32px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">

        <!-- Header -->
        <tr><td style="background:#1c1c28;padding:24px 32px;">
          <p style="margin:0;font-size:13px;font-weight:600;color:#8b7cf7;letter-spacing:0.05em;text-transform:uppercase;">Easeful</p>
          <h1 style="margin:6px 0 0;font-size:20px;font-weight:600;color:#e8e6f2;">New support request</h1>
        </td></tr>

        <!-- Meta strip -->
        <tr><td style="background:#f0eff8;padding:12px 32px;border-bottom:1px solid #e2e0f0;">
          <table cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="font-size:12px;color:#666;">
                <strong style="color:#333;">ID:</strong> <code style="font-size:11px;">${esc(record.id)}</code>
              </td>
              <td align="right" style="font-size:12px;color:#666;">
                ${new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zagreb', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(record.created_at))}
              </td>
            </tr>
          </table>
        </td></tr>

        <!-- Body -->
        <tr><td style="padding:28px 32px;">

          <!-- User info -->
          <h2 style="margin:0 0 12px;font-size:13px;font-weight:600;color:#888;text-transform:uppercase;letter-spacing:0.06em;">User</h2>
          <table cellpadding="4" cellspacing="0" width="100%" style="font-size:14px;margin-bottom:24px;">
            <tr><td style="color:#888;width:110px;">Name</td><td style="color:#333;">${esc(name)}</td></tr>
            <tr><td style="color:#888;">Email</td><td style="color:#333;">${esc(email)}</td></tr>
            <tr><td style="color:#888;">User ID</td><td><code style="font-size:12px;color:#555;">${esc(record.user_id)}</code></td></tr>
            <tr><td style="color:#888;">Plan</td><td style="color:#333;">${esc(plan)}</td></tr>
            <tr><td style="color:#888;">Language</td><td style="color:#333;">${esc(language)}</td></tr>
            <tr><td style="color:#888;">Currency</td><td style="color:#333;">${esc(currency)}</td></tr>
          </table>

          <!-- Request info -->
          <h2 style="margin:0 0 12px;font-size:13px;font-weight:600;color:#888;text-transform:uppercase;letter-spacing:0.06em;">Request</h2>
          <table cellpadding="4" cellspacing="0" width="100%" style="font-size:14px;margin-bottom:24px;">
            <tr><td style="color:#888;width:110px;">Reason</td><td style="color:#333;font-weight:500;">${esc(record.reason)}</td></tr>
          </table>

          <!-- Message -->
          <h2 style="margin:0 0 10px;font-size:13px;font-weight:600;color:#888;text-transform:uppercase;letter-spacing:0.06em;">Message</h2>
          <div style="background:#f6f6f9;border-radius:8px;padding:16px;font-size:14px;color:#333;line-height:1.6;white-space:pre-wrap;margin-bottom:24px;">${esc(record.message)}</div>

          <!-- Attachments -->
          <h2 style="margin:0 0 10px;font-size:13px;font-weight:600;color:#888;text-transform:uppercase;letter-spacing:0.06em;">Attachments (${attachmentLinks.length})</h2>
          <ul style="margin:0;padding:0 0 0 18px;font-size:14px;line-height:1.8;">
            ${attachmentRows}
          </ul>

        </td></tr>

        <!-- Footer -->
        <tr><td style="background:#f0eff8;padding:16px 32px;border-top:1px solid #e2e0f0;font-size:12px;color:#aaa;text-align:center;">
          Easeful internal support alert · Do not forward
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function buildText(
  record: SupportRequest,
  profile: Profile | null,
  attachmentLinks: AttachmentLink[],
): string {
  const name = profile?.display_name ?? '—';
  const email = profile?.email ?? '—';
  const plan = profile?.plan ?? '—';
  const language = profile?.language ?? '—';
  const currency = profile?.currency ?? '—';

  const attachmentLines = attachmentLinks.length > 0
    ? attachmentLinks.map(a =>
        a.url ? `  • ${a.name} (${formatBytes(a.size)})\n    ${a.url}` : `  • ${a.name} (${formatBytes(a.size)}, link unavailable)`
      ).join('\n')
    : '  None';

  return [
    '=== EASEFUL SUPPORT REQUEST ===',
    '',
    `ID:        ${record.id}`,
    `Created:   ${record.created_at}`,
    '',
    '--- USER ---',
    `Name:      ${name}`,
    `Email:     ${email}`,
    `User ID:   ${record.user_id}`,
    `Plan:      ${plan}`,
    `Language:  ${language}`,
    `Currency:  ${currency}`,
    '',
    '--- REQUEST ---',
    `Reason:    ${record.reason}`,
    '',
    '--- MESSAGE ---',
    record.message,
    '',
    `--- ATTACHMENTS (${attachmentLinks.length}) ---`,
    attachmentLines,
  ].join('\n');
}

/** Minimal HTML escaping to prevent injection in email body */
function esc(str: string | null | undefined): string {
  return (str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ─── Handler ──────────────────────────────────────────────────────────────────

serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  // Validate env up front
  let env: ReturnType<typeof getEnv>;
  try {
    env = getEnv();
  } catch (e) {
    console.error('[notify]', (e as Error).message);
    return new Response('Server misconfiguration', { status: 500 });
  }

  // Parse webhook payload
  let payload: WebhookPayload;
  try {
    payload = await req.json();
  } catch {
    console.error('[notify] Failed to parse request body');
    return new Response('Invalid JSON', { status: 400 });
  }

  // Only act on INSERT to support_requests
  if (payload.type !== 'INSERT' || payload.table !== 'support_requests') {
    return new Response('Ignored', { status: 200 });
  }

  const record = payload.record;
  if (!record?.id || !record?.user_id || !record?.reason || !record?.message) {
    console.error('[notify] Incomplete record in payload:', JSON.stringify(record));
    return new Response('Invalid payload', { status: 400 });
  }

  // Build service-role Supabase client for profile + signed URLs
  const supabase = createClient(env.supabaseUrl, env.serviceRoleKey, {
    auth: { persistSession: false },
  });

  // Fetch profile — degrade gracefully on failure
  const profile = await fetchProfile(supabase, record.user_id);

  // Generate signed URLs for attachments — skip failed ones, don't abort
  const attachments = record.attachments ?? [];
  const attachmentLinks = attachments.length > 0
    ? await buildAttachmentLinks(supabase, attachments)
    : [];

  // Build email
  const subject = buildSubject(record, profile);
  const html = buildHtml(record, profile, attachmentLinks);
  const text = buildText(record, profile, attachmentLinks);

  // Reply-To: user's email if available
  const replyTo = profile?.email ? [profile.email] : undefined;

  const emailRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${env.resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `Easeful Support <${env.fromEmail}>`,
      to: [env.toEmail],
      ...(replyTo ? { reply_to: replyTo } : {}),
      subject,
      html,
      text,
    }),
  });

  if (!emailRes.ok) {
    const body = await emailRes.text();
    console.error(`[notify] Resend error ${emailRes.status}:`, body);
    return new Response('Failed to send email', { status: 502 });
  }

  console.log(`[notify] Support email sent for request ${record.id} (user: ${record.user_id})`);
  return new Response('OK', { status: 200 });
});
