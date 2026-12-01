/** Repository functions for local data, with change notifications for the UI. */
import { uid } from '@/lib/format';
import * as idb from './idb';
import { blankProject, migrateProject } from './migrations';
import { DownloadRecord, EventProject, SavedDocument, SavedTemplate } from './types';
import { loadPrefs, savePrefs } from './prefs';

type Listener = () => void;
const listeners = new Set<Listener>();
export function subscribeData(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
function changed() {
  listeners.forEach((l) => l());
}

export class StorageError extends Error {}

async function safe<T>(fn: () => Promise<T>, msg: string): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    const quota = e instanceof DOMException && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    throw new StorageError(quota ? 'Your browser storage is full. Export a backup and delete old projects or documents to free space.' : `${msg} Your browser may be blocking site storage.`);
  }
}

// ---------------------------------------------------------------- projects

export async function listProjects(): Promise<EventProject[]> {
  const rows = await safe(() => idb.getAll<Record<string, unknown>>('projects'), 'Could not read your projects.');
  return rows.map(migrateProject).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProject(id: string): Promise<EventProject | undefined> {
  const row = await safe(() => idb.get<Record<string, unknown>>('projects', id), 'Could not read the project.');
  return row ? migrateProject(row) : undefined;
}

export async function saveProject(p: EventProject): Promise<EventProject> {
  const next = { ...p, updatedAt: Date.now() };
  await safe(() => idb.put('projects', next), 'Could not save the project.');
  changed();
  return next;
}

export async function createProject(fields: Partial<EventProject>): Promise<EventProject> {
  const prefs = loadPrefs();
  const p = { ...blankProject(uid('evt_'), Date.now(), prefs.currency, prefs.country), ...fields };
  await saveProject(p);
  if (!prefs.activeProjectId) savePrefs({ activeProjectId: p.id });
  return p;
}

export async function updateProject(id: string, patch: Partial<EventProject> | ((p: EventProject) => Partial<EventProject>)): Promise<EventProject> {
  const cur = await getProject(id);
  if (!cur) throw new StorageError('This project no longer exists on this device.');
  const delta = typeof patch === 'function' ? patch(cur) : patch;
  return saveProject({ ...cur, ...delta });
}

export async function deleteProject(id: string): Promise<void> {
  await safe(() => idb.del('projects', id), 'Could not delete the project.');
  const docs = await listDocuments();
  for (const d of docs.filter((d) => d.projectId === id)) await idb.del('documents', d.id);
  if (loadPrefs().activeProjectId === id) savePrefs({ activeProjectId: null });
  changed();
}

export async function duplicateProject(id: string): Promise<EventProject> {
  const cur = await getProject(id);
  if (!cur) throw new StorageError('Project not found.');
  const copy: EventProject = structuredClone({ ...cur, id: uid('evt_'), name: `${cur.name || 'Untitled'} (copy)`, createdAt: Date.now(), isDemo: false, archived: false });
  await saveProject(copy);
  return copy;
}

/** Clear planning data but keep the core event details. */
export async function resetProject(id: string): Promise<EventProject> {
  return updateProject(id, { budgetItems: [], tasks: [], runSheet: [], salesRecords: [], cashItems: [], toolData: {} });
}

export async function saveToolData(projectId: string, toolId: string, data: unknown): Promise<void> {
  await updateProject(projectId, (p) => ({ toolData: { ...p.toolData, [toolId]: data } }));
}

// --------------------------------------------------------------- documents

export async function listDocuments(): Promise<SavedDocument[]> {
  const rows = await safe(() => idb.getAll<SavedDocument>('documents'), 'Could not read saved documents.');
  return rows.sort((a, b) => b.createdAt - a.createdAt);
}
export async function saveDocument(d: Omit<SavedDocument, 'id' | 'createdAt'>): Promise<SavedDocument> {
  const rec = { ...d, id: uid('doc_'), createdAt: Date.now() };
  await safe(() => idb.put('documents', rec), 'Could not save the document.');
  changed();
  return rec;
}
export async function deleteDocument(id: string) {
  await safe(() => idb.del('documents', id), 'Could not delete the document.');
  changed();
}

// --------------------------------------------------------------- templates

export async function listTemplates(): Promise<SavedTemplate[]> {
  const rows = await safe(() => idb.getAll<SavedTemplate>('templates'), 'Could not read saved templates.');
  return rows.sort((a, b) => b.createdAt - a.createdAt);
}
export async function saveTemplate(t: Omit<SavedTemplate, 'id' | 'createdAt'>): Promise<SavedTemplate> {
  const rec = { ...t, id: uid('tpl_'), createdAt: Date.now() };
  await safe(() => idb.put('templates', rec), 'Could not save the template.');
  changed();
  return rec;
}
export async function deleteTemplate(id: string) {
  await safe(() => idb.del('templates', id), 'Could not delete the template.');
  changed();
}

// --------------------------------------------------------------- downloads

export async function listDownloads(): Promise<DownloadRecord[]> {
  const rows = await safe(() => idb.getAll<DownloadRecord>('downloads'), 'Could not read downloads.');
  return rows.sort((a, b) => b.at - a.at);
}
export async function logDownload(r: Omit<DownloadRecord, 'id' | 'at'>) {
  try {
    await idb.put('downloads', { ...r, id: uid('dl_'), at: Date.now() });
    changed();
  } catch {
    /* logging a download must never block the download */
  }
}
export async function clearDownloads() {
  await idb.clearStore('downloads');
  changed();
}
