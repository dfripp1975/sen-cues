/**
 * Backup export/import. Files are validated before anything is written,
 * text is length-limited, and unknown keys are dropped.
 */
import { uid } from '@/lib/format';
import { migrateProject } from './migrations';
import { EventProject, SavedDocument } from './types';

export const BACKUP_FORMAT = 'eventtoolbox-backup';
export const BACKUP_VERSION = 1;
export const MAX_IMPORT_BYTES = 15 * 1024 * 1024;

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  app: 'EventToolbox';
  projects: EventProject[];
  documents: SavedDocument[];
}

export function buildBackup(projects: EventProject[], documents: SavedDocument[]): BackupFile {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), app: 'EventToolbox', projects, documents };
}

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  projects: EventProject[];
  documents: SavedDocument[];
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const arr = (v: unknown, max = 5000) => (Array.isArray(v) ? v.slice(0, max).filter(isObj) : []);

/** Deep-clean arbitrary JSON: strip prototype-pollution keys, cap depth and string length. */
export function cleanJson(v: unknown, depth = 0): unknown {
  if (depth > 12) return null;
  if (typeof v === 'string') return v.slice(0, 50000);
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'boolean' || v === null) return v;
  if (Array.isArray(v)) return v.slice(0, 5000).map((x) => cleanJson(x, depth + 1));
  if (isObj(v)) {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      out[k.slice(0, 200)] = cleanJson(val, depth + 1);
    }
    return out;
  }
  return null;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const date = (v: unknown) => (typeof v === 'string' && ISO.test(v) ? v : '');
const time = (v: unknown) => (typeof v === 'string' && /^\d{2}:\d{2}$/.test(v) ? v : '');

export function sanitiseProject(raw: Record<string, unknown>): EventProject {
  const r = cleanJson(raw) as Record<string, unknown>;
  const m = migrateProject({ ...r, id: str(r.id, 100) || uid('evt_') });
  return {
    ...m,
    name: str(m.name, 300),
    description: str(m.description),
    startDate: date(m.startDate),
    endDate: date(m.endDate),
    startTime: time(m.startTime),
    endTime: time(m.endTime),
    expectedAttendance: num(m.expectedAttendance),
    capacity: num(m.capacity),
    ticketPrice: num(m.ticketPrice),
    otherRevenue: num(m.otherRevenue),
    financialTarget: num(m.financialTarget),
    budget: num(m.budget),
    budgetItems: arr(m.budgetItems) as unknown as EventProject['budgetItems'],
    tasks: arr(m.tasks) as unknown as EventProject['tasks'],
    runSheet: arr(m.runSheet) as unknown as EventProject['runSheet'],
    salesRecords: arr(m.salesRecords) as unknown as EventProject['salesRecords'],
    cashItems: arr(m.cashItems) as unknown as EventProject['cashItems'],
    toolData: isObj(m.toolData) ? (m.toolData as Record<string, unknown>) : {},
    createdAt: num(m.createdAt) ?? Date.now(),
    updatedAt: Date.now(),
    archived: !!m.archived,
    isDemo: !!m.isDemo,
  };
}

export function validateBackup(text: string): ValidationResult {
  const errors: string[] = [];
  const fail = (e: string): ValidationResult => ({ ok: false, errors: [e], projects: [], documents: [] });
  if (text.length > MAX_IMPORT_BYTES) return fail('This file is too large to be an EventToolbox backup.');
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return fail('This file is not valid JSON. It may be damaged or not an EventToolbox backup.');
  }
  if (!isObj(data)) return fail('This file is not an EventToolbox backup.');
  if (data.format !== BACKUP_FORMAT) return fail('This file is not an EventToolbox backup (missing format marker).');
  if (typeof data.version !== 'number' || data.version > BACKUP_VERSION)
    return fail('This backup was made by a newer version of EventToolbox. Refresh the page to get the latest version, then try again.');
  const projects: EventProject[] = [];
  for (const p of arr(data.projects, 500)) {
    if (typeof p.id !== 'string' || typeof p.name !== 'string') {
      errors.push('A project without an id or name was skipped.');
      continue;
    }
    try {
      projects.push(sanitiseProject(p));
    } catch {
      errors.push(`Project "${str(p.name, 80)}" could not be read and was skipped.`);
    }
  }
  const documents: SavedDocument[] = [];
  for (const d of arr(data.documents, 2000)) {
    if (typeof d.id !== 'string' || !isObj(d.doc) || !Array.isArray((d.doc as Record<string, unknown>).sections)) {
      errors.push('A saved document was damaged and skipped.');
      continue;
    }
    documents.push(cleanJson(d) as SavedDocument);
  }
  if (!projects.length && !documents.length) return { ok: false, errors: ['The backup contains no projects or documents.', ...errors], projects, documents };
  return { ok: true, errors, projects, documents };
}
