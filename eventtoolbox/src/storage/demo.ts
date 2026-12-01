/** Optional, clearly labelled demonstration project. Users can explore and delete it. */
import { toISODate, uid } from '@/lib/format';
import { createProject } from './repo';
import { defaultDocSettings } from './migrations';
import type { EventProject } from './types';

export async function createDemoProject(today = new Date()): Promise<EventProject> {
  const d = (n: number) => { const x = new Date(today); x.setDate(x.getDate() + n); return toISODate(x); };
  const t = (title: string, workstream: string, due: number, status: 'todo' | 'in_progress' | 'done' = 'todo', owner = '') => ({ id: uid('t'), title, workstream, owner, start: '', due: d(due), status, priority: 'medium' as const, dependsOn: [], notes: '' });
  const b = (category: string, description: string, estimated: number, actual: number | null, paid: number, due: number | null, supplier = '') => ({ id: uid('b'), category, description, estimated, actual, paid, dueDate: due === null ? '' : d(due), supplier, notes: '' });
  const r = (phase: 'setup' | 'live' | 'breakdown', start: string, end: string, activity: string, location: string, responsible: string) => ({ id: uid('rs'), day: 1, phase, start, end, activity, location, responsible, department: '', equipment: '', notes: '', status: 'planned' as const, fixed: false });
  return createProject({
    isDemo: true,
    name: 'DEMO — Summer Business Summit',
    type: 'Conference',
    description: 'A demonstration project with example data. Explore it, change it, then delete it from My Events whenever you like.',
    startDate: d(42), endDate: d(42), startTime: '09:00', endTime: '17:30',
    venueName: 'Example Conference Centre', venueLocation: '1 Example Street, Example City', country: 'United Kingdom', currency: 'GBP',
    expectedAttendance: 260, capacity: 300, ticketPrice: 49, otherRevenue: 3500, financialTarget: 4000, budget: 13000,
    objectives: 'Bring together 250+ local business owners; secure three returning sponsors; average satisfaction of 4.2/5 or better.',
    status: 'confirmed',
    budgetItems: [b('Venue', 'Main hall and breakout rooms', 4200, 4200, 1500, 14, 'Example Conference Centre'), b('Catering', 'Lunch and refreshments', 4100, null, 0, 35, 'Example Catering Co'), b('Equipment & AV', 'AV package', 1800, 1650, 1650, null, 'Example AV'), b('Marketing', 'Social ads and print', 900, 420, 420, null), b('Speakers', 'Travel and fees', 1200, null, 0, 28), b('Insurance', 'Public liability', 250, 250, 250, null), b('Contingency', 'Reserve', 550, null, 0, null)],
    tasks: [t('Book venue', 'Venue', -60, 'done', 'Jordan'), t('Launch ticket sales', 'Tickets', -40, 'done', 'Alex'), t('Confirm speakers', 'Programme', -2, 'in_progress', 'Priya'), t('Complete risk assessment', 'Compliance', 10, 'todo', 'Jordan'), t('Send supplier briefs', 'Operations', 14, 'todo', 'Sam'), t('Confirm catering numbers', 'Catering', 28, 'todo', 'Sam'), t('Brief stewards', 'People', 38, 'todo', 'Alex'), t('Send post-event survey', 'Evaluation', 43, 'todo', 'Priya')],
    runSheet: [r('setup', '07:00', '08:30', 'AV setup and sound check', 'Main hall', 'AV team'), r('setup', '08:30', '08:45', 'Staff briefing', 'Main hall', 'Duty manager'), r('live', '09:00', '09:45', 'Registration and coffee', 'Foyer', 'Front of house'), r('live', '09:45', '10:00', 'Welcome', 'Main hall', 'Host'), r('live', '10:00', '10:45', 'Keynote', 'Main hall', 'AV team'), r('live', '12:30', '13:30', 'Lunch', 'Foyer', 'Catering'), r('breakdown', '17:30', '19:00', 'Breakdown', 'Main hall', 'AV team')],
    salesRecords: Array.from({ length: 30 }, (_, i) => ({ id: uid('s'), date: d(-29 + i), sold: i === 0 ? 35 : 3 + ((i * 7) % 6) })),
    docSettings: { ...defaultDocSettings(), company: 'Example Events Ltd', preparedBy: 'Jordan (demo)', eventManager: 'Jordan (demo)', dutyManager: 'Sam (demo)' },
  });
}
