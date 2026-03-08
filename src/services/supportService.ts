import { supabase } from '../lib/supabase';

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface AttachmentMeta {
  path: string;
  name: string;
  type: string;
  size: number;
}

export interface SubmitSupportRequestParams {
  reason: string;
  message: string;
  files: File[];
}

// ─── Storage bucket ───────────────────────────────────────────────────────────
// Bucket: support-attachments (private, RLS requires path to start with auth.uid())

const BUCKET = 'support-attachments';

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function uploadAttachments(
  userId: string,
  requestId: string,
  files: File[],
): Promise<AttachmentMeta[]> {
  const results: AttachmentMeta[] = [];

  for (const file of files) {
    const filePath = `${userId}/${requestId}/${crypto.randomUUID()}-${file.name}`;

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(filePath, file, { contentType: file.type, upsert: false });

    if (error) {
      throw new Error(`Upload failed for "${file.name}": ${error.message}`);
    }

    results.push({
      path: filePath,
      name: file.name,
      type: file.type,
      size: file.size,
    });
  }

  return results;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Resolves the authenticated user, uploads any attachments to Storage under
 * {userId}/{requestId}/{uuid}-{filename}, then inserts a row into
 * public.support_requests.
 *
 * If the DB insert fails after uploads have succeeded, the orphaned files are
 * left in storage — cleanup can be handled via a Supabase scheduled job.
 */
export async function submitSupportRequest({
  reason,
  message,
  files,
}: SubmitSupportRequestParams): Promise<void> {
  // 1. Verify authenticated session
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    throw new Error('You must be signed in to submit a support request.');
  }

  const requestId = crypto.randomUUID();

  // 2. Upload attachments (may be empty)
  const attachments: AttachmentMeta[] = files.length > 0
    ? await uploadAttachments(user.id, requestId, files)
    : [];

  // 3. Insert support request row
  const { error: insertError } = await supabase
    .from('support_requests')
    .insert({
      id: requestId,
      user_id: user.id,
      reason,
      message: message.trim(),
      attachments,
    });

  if (insertError) {
    throw new Error(`Failed to submit request: ${insertError.message}`);
  }
}
