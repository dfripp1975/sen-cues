import { buildBackup } from '@/storage/backup';
import { listDocuments } from '@/storage/repo';
import type { EventProject } from '@/storage/types';
import { downloadText } from '@/lib/export/download';
import { slugFile, stamp } from '@/lib/export/report';
import { savePrefs } from '@/storage/prefs';

export async function exportProjects(projects: EventProject[], name: string) {
  const ids = new Set(projects.map((p) => p.id));
  const docs = (await listDocuments()).filter((d) => d.projectId && ids.has(d.projectId));
  downloadText(JSON.stringify(buildBackup(projects, docs), null, 2), `eventtoolbox-${slugFile(name)}-${stamp()}.json`, 'application/json', { format: 'json', projectId: projects.length === 1 ? projects[0].id : null });
  savePrefs({ lastBackupAt: Date.now() });
}
