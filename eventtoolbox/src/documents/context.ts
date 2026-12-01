import type { EventProject, DocSettings } from '@/storage/types';
import type { Formatters } from '@/hooks/usePrefs';
import { DocContext, DEFAULT_ANSWERS } from './templates';
import { sortRunItems } from '@/engines/runsheet';
import { GeneratedDoc } from './model';

/** Build the template context from an event project (or blank) plus document settings. */
export function buildDocContext(p: EventProject | null, ds: DocSettings, fmt: Formatters): DocContext {
  const dates = p?.startDate ? (p.endDate && p.endDate !== p.startDate ? `${fmt.date(p.startDate)} – ${fmt.date(p.endDate)}` : fmt.date(p.startDate)) : '';
  const times = p?.startTime ? `${fmt.time(p.startTime)}${p.endTime ? ' – ' + fmt.time(p.endTime) : ''}` : '';
  const multiDay = new Set(p?.runSheet.map((r) => r.day) ?? []).size > 1;
  return {
    eventName: p?.name ?? '', eventType: p?.type ?? '', description: p?.description ?? '', dates, times,
    venueName: p?.venueName ?? '', venueLocation: p?.venueLocation ?? '', country: p?.country ?? '',
    expectedAttendance: p?.expectedAttendance ?? null, capacity: p?.capacity ?? null, objectives: p?.objectives ?? '',
    company: ds.company, preparedBy: ds.preparedBy, approvedBy: ds.approvedBy, version: ds.version, revisionDate: ds.revisionDate ? fmt.date(ds.revisionDate) : '',
    brandColour: ds.brandColour, logoDataUrl: ds.logoDataUrl, eventManager: ds.eventManager, dutyManager: ds.dutyManager, firstAidProvider: ds.firstAidProvider,
    emergencyContact: ds.emergencyContact, assemblyPoint: ds.assemblyPoint, nearestHospital: ds.nearestHospital, accessInfo: ds.accessInfo, travelInfo: ds.travelInfo,
    schedule: sortRunItems(p?.runSheet ?? []).filter((r) => r.status !== 'cancelled' && r.phase === 'live').map((r) => ({ time: `${multiDay ? `Day ${r.day} ` : ''}${fmt.time(r.start)}–${fmt.time(r.end)}`, activity: r.activity, location: r.location })),
    answers: { ...DEFAULT_ANSWERS, ...ds.answers },
  };
}

/** Apply saved per-section overrides to a freshly generated document. */
export function applyOverrides(doc: GeneratedDoc, overrides: Record<string, string> | undefined): GeneratedDoc {
  if (!overrides) return doc;
  return { ...doc, sections: doc.sections.map((s) => (overrides[s.id] !== undefined ? { ...s, override: overrides[s.id] } : s)) };
}
