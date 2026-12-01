import { logDownload } from '@/storage/repo';
import type { DownloadRecord } from '@/storage/types';

export function downloadBlob(blob: Blob, filename: string, meta?: { format: DownloadRecord['format']; toolId?: string; projectId?: string | null }) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  if (meta) void logDownload({ filename, ...meta });
}

export function downloadText(text: string, filename: string, mime: string, meta?: Parameters<typeof downloadBlob>[2]) {
  downloadBlob(new Blob([text], { type: mime }), filename, meta);
}
