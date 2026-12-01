/** Event Timeline Generator: turns an event date + profile into a dated task plan. */
import { parseISODate, toISODate } from '@/lib/format';
import { addDays, daysBetween } from './dates';

export type EventScale = 'small' | 'medium' | 'large';

export interface TimelineOptions {
  eventDate: string;
  startDate: string; // when planning starts (usually today)
  scale: EventScale;
  hasTicketing: boolean;
  hasCatering: boolean;
  hasSpeakers: boolean;
  hasExhibitors: boolean;
  hasSponsors: boolean;
  hasAlcohol: boolean;
  isOutdoor: boolean;
  hasVolunteers: boolean;
}

export interface TemplateTask {
  key: string;
  title: string;
  workstream: string;
  /** Ideal weeks before the event (for a medium event). */
  weeksBefore: number;
  when?: (o: TimelineOptions) => boolean;
}

export interface TimelineTask {
  key: string;
  title: string;
  workstream: string;
  dueDate: string;
  idealDate: string;
  compressed: boolean;
  overdueAtStart: boolean;
}

export interface TimelineResult {
  valid: boolean;
  error?: string;
  leadWeeks: number;
  idealLeadWeeks: number;
  compressionRatio: number;
  tasks: TimelineTask[];
  warnings: string[];
}

export const TIMELINE_TEMPLATE: TemplateTask[] = [
  { key: 'objectives', title: 'Define event objectives, audience and success measures', workstream: 'Strategy', weeksBefore: 26 },
  { key: 'budget', title: 'Draft the event budget and break-even point', workstream: 'Finance', weeksBefore: 26 },
  { key: 'venue-shortlist', title: 'Shortlist and visit venues', workstream: 'Venue', weeksBefore: 24 },
  { key: 'venue-book', title: 'Book the venue and pay deposit', workstream: 'Venue', weeksBefore: 22 },
  { key: 'insurance', title: 'Arrange event insurance', workstream: 'Compliance', weeksBefore: 20 },
  { key: 'speakers-invite', title: 'Invite speakers or performers', workstream: 'Programme', weeksBefore: 20, when: (o) => o.hasSpeakers },
  { key: 'sponsor-pack', title: 'Prepare and send sponsorship proposal', workstream: 'Commercial', weeksBefore: 20, when: (o) => o.hasSponsors },
  { key: 'licences', title: 'Check licences and permissions needed', workstream: 'Compliance', weeksBefore: 18 },
  { key: 'alcohol-licence', title: 'Apply for alcohol licence / temporary event notice if required', workstream: 'Compliance', weeksBefore: 12, when: (o) => o.hasAlcohol },
  { key: 'ticketing-setup', title: 'Set up ticketing and pricing tiers', workstream: 'Tickets', weeksBefore: 17, when: (o) => o.hasTicketing },
  { key: 'branding', title: 'Create event branding and listing copy', workstream: 'Marketing', weeksBefore: 17 },
  { key: 'launch', title: 'Launch event page and open sales/registration', workstream: 'Marketing', weeksBefore: 16 },
  { key: 'exhibitor-sales', title: 'Open exhibitor bookings and send information pack', workstream: 'Commercial', weeksBefore: 16, when: (o) => o.hasExhibitors },
  { key: 'catering-quotes', title: 'Get catering quotes and menu options', workstream: 'Catering', weeksBefore: 14, when: (o) => o.hasCatering },
  { key: 'av', title: 'Book AV, staging and equipment', workstream: 'Operations', weeksBefore: 12 },
  { key: 'outdoor-plan', title: 'Plan weather contingency, ground conditions and temporary structures', workstream: 'Operations', weeksBefore: 12, when: (o) => o.isOutdoor },
  { key: 'risk', title: 'Complete risk assessment (with competent review)', workstream: 'Compliance', weeksBefore: 10 },
  { key: 'programme', title: 'Confirm programme and agenda', workstream: 'Programme', weeksBefore: 10 },
  { key: 'volunteers', title: 'Recruit volunteers', workstream: 'People', weeksBefore: 10, when: (o) => o.hasVolunteers },
  { key: 'early-bird', title: 'Close early bird pricing', workstream: 'Tickets', weeksBefore: 8, when: (o) => o.hasTicketing },
  { key: 'staffing', title: 'Confirm staffing plan and rota', workstream: 'People', weeksBefore: 6 },
  { key: 'supplier-briefs', title: 'Send supplier briefs and confirm delivery times', workstream: 'Operations', weeksBefore: 5 },
  { key: 'emergency', title: 'Agree emergency plan with the venue', workstream: 'Compliance', weeksBefore: 4 },
  { key: 'marketing-push', title: 'Final marketing push', workstream: 'Marketing', weeksBefore: 4 },
  { key: 'speaker-brief', title: 'Send speaker information pack', workstream: 'Programme', weeksBefore: 3, when: (o) => o.hasSpeakers },
  { key: 'attendee-info', title: 'Send attendee information pack', workstream: 'Attendees', weeksBefore: 2 },
  { key: 'catering-numbers', title: 'Confirm final catering numbers and dietary needs', workstream: 'Catering', weeksBefore: 2, when: (o) => o.hasCatering },
  { key: 'run-sheet', title: 'Finalise run-sheet', workstream: 'Operations', weeksBefore: 2 },
  { key: 'briefing', title: 'Brief staff and volunteers', workstream: 'People', weeksBefore: 1 },
  { key: 'print', title: 'Print signage, badges and check-in lists', workstream: 'Operations', weeksBefore: 1 },
  { key: 'final-checks', title: 'Final readiness check', workstream: 'Operations', weeksBefore: 0.3 },
  { key: 'survey', title: 'Send post-event survey', workstream: 'Evaluation', weeksBefore: -0.3 },
  { key: 'payments', title: 'Settle supplier invoices', workstream: 'Finance', weeksBefore: -2 },
  { key: 'report', title: 'Write post-event report and lessons learned', workstream: 'Evaluation', weeksBefore: -3 },
];

const SCALE_FACTOR: Record<EventScale, number> = { small: 0.6, medium: 1, large: 1.5 };

export function generateTimeline(o: TimelineOptions): TimelineResult {
  const ev = parseISODate(o.eventDate);
  const start = parseISODate(o.startDate);
  if (!ev || !start) return { valid: false, error: 'Enter valid start and event dates.', leadWeeks: 0, idealLeadWeeks: 0, compressionRatio: 1, tasks: [], warnings: [] };
  const leadDays = daysBetween(start, ev);
  if (leadDays < 1) return { valid: false, error: 'The event date must be after the planning start date.', leadWeeks: 0, idealLeadWeeks: 0, compressionRatio: 1, tasks: [], warnings: [] };

  const f = SCALE_FACTOR[o.scale];
  const applicable = TIMELINE_TEMPLATE.filter((t) => !t.when || t.when(o));
  const idealLeadDays = Math.max(...applicable.map((t) => t.weeksBefore * f * 7));
  // Compress pre-event tasks proportionally when there's less lead time than ideal.
  const ratio = idealLeadDays > leadDays ? leadDays / idealLeadDays : 1;
  const warnings: string[] = [];
  if (ratio < 1)
    warnings.push(
      `You have ${Math.floor(leadDays / 7)} weeks; a ${o.scale} event of this kind typically needs about ${Math.ceil(idealLeadDays / 7)}. Tasks have been compressed to fit — prioritise venue, insurance and safety items.`,
    );
  if (ratio < 0.35) warnings.push('The timeline is very compressed. Some suppliers and licences may not be obtainable in time.');

  const tasks = applicable
    .map((t) => {
      const idealOffset = Math.round(t.weeksBefore * f * 7);
      const offset = t.weeksBefore > 0 ? Math.round(idealOffset * ratio) : Math.round(t.weeksBefore * 7);
      const due = addDays(ev, -offset);
      const ideal = addDays(ev, -idealOffset);
      return {
        key: t.key,
        title: t.title,
        workstream: t.workstream,
        dueDate: toISODate(due),
        idealDate: toISODate(t.weeksBefore > 0 ? ideal : due),
        compressed: ratio < 1 && t.weeksBefore > 0,
        overdueAtStart: daysBetween(start, ideal) < 0 && t.weeksBefore > 0,
      };
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return { valid: true, leadWeeks: leadDays / 7, idealLeadWeeks: idealLeadDays / 7, compressionRatio: ratio, tasks, warnings };
}
