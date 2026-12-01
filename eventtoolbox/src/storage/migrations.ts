import { DEFAULT_ANSWERS } from '@/documents/templates';
import { EventProject, PROJECT_SCHEMA_VERSION, DocSettings } from './types';

export function defaultDocSettings(): DocSettings {
  return {
    company: '', preparedBy: '', approvedBy: '', version: '1.0', revisionDate: '', brandColour: '#0D9488',
    eventManager: '', dutyManager: '', firstAidProvider: '', emergencyContact: '', assemblyPoint: '',
    nearestHospital: '', accessInfo: '', travelInfo: '', answers: { ...DEFAULT_ANSWERS }, overrides: {},
  };
}

export function blankProject(id: string, now: number, currency = 'GBP', country = 'United Kingdom'): EventProject {
  return {
    id, schemaVersion: PROJECT_SCHEMA_VERSION, createdAt: now, updatedAt: now, archived: false,
    name: '', type: 'Conference', description: '', startDate: '', endDate: '', startTime: '', endTime: '',
    venueName: '', venueLocation: '', country, currency, expectedAttendance: null, capacity: null, ticketPrice: null,
    otherRevenue: null, financialTarget: null, budget: null, objectives: '', status: 'planning', notes: '',
    budgetItems: [], tasks: [], runSheet: [], salesRecords: [], cashItems: [], docSettings: defaultDocSettings(), toolData: {},
  };
}

/**
 * Upgrade a project record of any known older schema to the current one.
 * Add a `case` for each new version; never remove old cases.
 */
export function migrateProject(raw: Record<string, unknown>): EventProject {
  const v = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 0;
  let p = { ...raw } as Record<string, unknown>;
  if (v < 1) {
    // v0 → v1: fill every collection and nested settings with defaults.
    const base = blankProject(String(p.id), typeof p.createdAt === 'number' ? p.createdAt : Date.now());
    p = { ...base, ...p, docSettings: { ...base.docSettings, ...(p.docSettings as object), answers: { ...base.docSettings.answers, ...((p.docSettings as DocSettings | undefined)?.answers ?? {}) } } };
    p.schemaVersion = 1;
  }
  // Future: if (v < 2) { ... p.schemaVersion = 2; }
  return p as unknown as EventProject;
}
