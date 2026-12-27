import { parseData, type StoredData } from './schema';

/** Hands a text file to the browser's download. Nothing leaves the device. */
export function downloadFile(name: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function exportData(data: StoredData): void {
  const exportedAt = new Date().toISOString();
  downloadFile(
    `easeful-${exportedAt.slice(0, 10)}.json`,
    JSON.stringify({ app: 'easeful', exportedAt, ...data }, null, 2),
  );
}

export type BackupResult =
  | { ok: true; data: StoredData; exportedAt: Date }
  | { ok: false; reason: 'invalid' | 'newer' };

/** Reads and validates an export file. Changes nothing. */
export async function readBackupFile(file: File): Promise<BackupResult> {
  try {
    const json = JSON.parse(await file.text());
    const result = parseData(json);
    if (!result.ok) return result;
    const exportedAt = new Date(json.exportedAt);
    if (json.app !== 'easeful' || Number.isNaN(exportedAt.getTime())) return { ok: false, reason: 'invalid' };
    return { ...result, exportedAt };
  } catch {
    return { ok: false, reason: 'invalid' };
  }
}
