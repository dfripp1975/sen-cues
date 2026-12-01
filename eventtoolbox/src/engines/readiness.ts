/** Event Readiness Checker / Operational readiness scoring. */
export type Weight = 'critical' | 'important' | 'recommended';
export type Answer = 'yes' | 'partial' | 'no' | 'na';

export interface ReadinessItem {
  id: string;
  area: string;
  text: string;
  weight: Weight;
}

export const WEIGHT_POINTS: Record<Weight, number> = { critical: 5, important: 3, recommended: 1 };

export const READINESS_ITEMS: ReadinessItem[] = [
  // Venue
  { id: 'v1', area: 'Venue', text: 'Venue contract signed and deposit paid', weight: 'critical' },
  { id: 'v2', area: 'Venue', text: 'Capacity confirmed by the venue for your layout', weight: 'critical' },
  { id: 'v3', area: 'Venue', text: 'Access times for setup and breakdown agreed', weight: 'important' },
  { id: 'v4', area: 'Venue', text: 'Floor plan or layout agreed with the venue', weight: 'important' },
  { id: 'v5', area: 'Venue', text: 'Accessibility arrangements checked (step-free access, toilets, seating)', weight: 'important' },
  // Safety
  { id: 's1', area: 'Safety & compliance', text: 'Risk assessment completed and reviewed by a competent person', weight: 'critical' },
  { id: 's2', area: 'Safety & compliance', text: 'Emergency and evacuation procedures agreed with the venue', weight: 'critical' },
  { id: 's3', area: 'Safety & compliance', text: 'Event insurance (e.g. public liability) in place', weight: 'critical' },
  { id: 's4', area: 'Safety & compliance', text: 'First aid provision arranged', weight: 'critical' },
  { id: 's5', area: 'Safety & compliance', text: 'Licences and permissions obtained where required (e.g. alcohol, music, road use)', weight: 'important' },
  { id: 's6', area: 'Safety & compliance', text: 'Supplier insurance and safety documents collected', weight: 'important' },
  // Finance
  { id: 'f1', area: 'Finance', text: 'Budget agreed and tracked', weight: 'important' },
  { id: 'f2', area: 'Finance', text: 'Break-even point understood', weight: 'important' },
  { id: 'f3', area: 'Finance', text: 'Supplier payment dates scheduled', weight: 'recommended' },
  { id: 'f4', area: 'Finance', text: 'Contingency budget set aside', weight: 'recommended' },
  // Tickets & attendees
  { id: 't1', area: 'Tickets & attendees', text: 'Ticketing or registration live and tested', weight: 'critical' },
  { id: 't2', area: 'Tickets & attendees', text: 'Attendee information (times, travel, access) sent', weight: 'important' },
  { id: 't3', area: 'Tickets & attendees', text: 'Check-in process and equipment ready', weight: 'important' },
  { id: 't4', area: 'Tickets & attendees', text: 'Dietary and access requirements collected', weight: 'important' },
  { id: 't5', area: 'Tickets & attendees', text: 'Refund and cancellation policy published', weight: 'recommended' },
  // People
  { id: 'p1', area: 'People', text: 'Staff and volunteer rota confirmed', weight: 'critical' },
  { id: 'p2', area: 'People', text: 'Briefing pack issued to staff and volunteers', weight: 'important' },
  { id: 'p3', area: 'People', text: 'Roles and responsibilities, including a duty manager, defined', weight: 'critical' },
  { id: 'p4', area: 'People', text: 'Speakers/performers confirmed with schedules', weight: 'important' },
  { id: 'p5', area: 'People', text: 'Key contacts list shared', weight: 'important' },
  // Suppliers & operations
  { id: 'o1', area: 'Suppliers & operations', text: 'Catering order and final numbers confirmed', weight: 'important' },
  { id: 'o2', area: 'Suppliers & operations', text: 'AV and equipment booked and tested', weight: 'important' },
  { id: 'o3', area: 'Suppliers & operations', text: 'Delivery and collection schedule agreed', weight: 'important' },
  { id: 'o4', area: 'Suppliers & operations', text: 'Run-sheet finalised and distributed', weight: 'critical' },
  { id: 'o5', area: 'Suppliers & operations', text: 'Signage and wayfinding prepared', weight: 'recommended' },
  { id: 'o6', area: 'Suppliers & operations', text: 'Wi-Fi and power requirements confirmed', weight: 'recommended' },
  // Marketing
  { id: 'm1', area: 'Marketing & communications', text: 'Event listing published with accurate details', weight: 'important' },
  { id: 'm2', area: 'Marketing & communications', text: 'Marketing plan running to schedule', weight: 'recommended' },
  { id: 'm3', area: 'Marketing & communications', text: 'Post-event survey prepared', weight: 'recommended' },
  { id: 'm4', area: 'Marketing & communications', text: 'Photography consent approach decided', weight: 'recommended' },
  // Contingency
  { id: 'c1', area: 'Contingency', text: 'Bad weather or disruption plan prepared', weight: 'important' },
  { id: 'c2', area: 'Contingency', text: 'Cancellation and postponement process agreed', weight: 'important' },
  { id: 'c3', area: 'Contingency', text: 'Backup suppliers or kit identified for critical items', weight: 'recommended' },
];

export interface ReadinessResult {
  score: number | null; // 0-100
  status: 'green' | 'amber' | 'red' | 'none';
  answered: number;
  total: number;
  criticalOutstanding: ReadinessItem[];
  byArea: { area: string; score: number | null; outstanding: number }[];
}

const VALUE: Record<Answer, number | null> = { yes: 1, partial: 0.5, no: 0, na: null };

export function scoreReadiness(answers: Record<string, Answer | undefined>, items: ReadinessItem[] = READINESS_ITEMS): ReadinessResult {
  let got = 0;
  let max = 0;
  let answered = 0;
  const areas = new Map<string, { got: number; max: number; outstanding: number }>();
  const critical: ReadinessItem[] = [];
  for (const it of items) {
    const a = answers[it.id];
    const area = areas.get(it.area) ?? { got: 0, max: 0, outstanding: 0 };
    areas.set(it.area, area);
    if (a) answered++;
    const v = a ? VALUE[a] : 0;
    if (v === null) continue; // not applicable
    const w = WEIGHT_POINTS[it.weight];
    got += v * w;
    max += w;
    area.got += v * w;
    area.max += w;
    if (v < 1) {
      area.outstanding++;
      if (it.weight === 'critical') critical.push(it);
    }
  }
  const score = max > 0 ? (got / max) * 100 : null;
  // Any unresolved critical item caps the status at amber; more than two at red.
  let status: ReadinessResult['status'] = 'none';
  if (score !== null && answered > 0) {
    status = score >= 85 ? 'green' : score >= 60 ? 'amber' : 'red';
    if (status === 'green' && critical.length > 0) status = 'amber';
    if (critical.length > 2) status = 'red';
  }
  return {
    score,
    status,
    answered,
    total: items.length,
    criticalOutstanding: critical,
    byArea: [...areas.entries()].map(([area, v]) => ({
      area,
      score: v.max > 0 ? (v.got / v.max) * 100 : null,
      outstanding: v.outstanding,
    })),
  };
}
