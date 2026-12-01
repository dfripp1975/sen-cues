/** Post-event report & analytics engine (NPS, satisfaction, plan vs actual). */
import { n, pct, safeDiv } from './common';

export interface NpsInput {
  promoters: number; // 9-10
  passives: number; // 7-8
  detractors: number; // 0-6
}

export function nps(i: NpsInput): { score: number | null; responses: number; promoterPct: number | null; detractorPct: number | null } {
  const total = n(i.promoters) + n(i.passives) + n(i.detractors);
  if (total <= 0) return { score: null, responses: 0, promoterPct: null, detractorPct: null };
  const p = (n(i.promoters) / total) * 100;
  const d = (n(i.detractors) / total) * 100;
  return { score: Math.round(p - d), responses: total, promoterPct: p, detractorPct: d };
}

/** Satisfaction from rating counts (index = rating 1..5). Returns mean and % satisfied (4-5). */
export function satisfaction(counts: number[]): { mean: number | null; satisfiedPct: number | null; responses: number } {
  const total = counts.reduce((a, b) => a + n(b), 0);
  if (total <= 0) return { mean: null, satisfiedPct: null, responses: 0 };
  const weighted = counts.reduce((a, c, idx) => a + n(c) * (idx + 1), 0);
  const satisfied = n(counts[3]) + n(counts[4]);
  return { mean: weighted / total, satisfiedPct: (satisfied / total) * 100, responses: total };
}

export interface PlanActual {
  label: string;
  planned: number | null;
  actual: number | null;
  /** true when higher actual is good (revenue), false when lower is good (cost). */
  higherIsBetter: boolean;
}

export function variance(row: PlanActual): { diff: number | null; diffPct: number | null; good: boolean | null } {
  if (row.planned === null || row.actual === null) return { diff: null, diffPct: null, good: null };
  const diff = row.actual - row.planned;
  return { diff, diffPct: pct(diff, Math.abs(row.planned)), good: diff === 0 ? true : row.higherIsBetter ? diff > 0 : diff < 0 };
}

export interface ReportInput {
  plannedAttendance: number | null;
  actualAttendance: number | null;
  ticketsSold: number | null;
  plannedRevenue: number | null;
  actualRevenue: number | null;
  plannedCost: number | null;
  actualCost: number | null;
  surveyInvites: number | null;
}

export function reportKpis(i: ReportInput, surveyResponses: number) {
  const profit = i.actualRevenue !== null && i.actualCost !== null ? i.actualRevenue - i.actualCost : null;
  const plannedProfit = i.plannedRevenue !== null && i.plannedCost !== null ? i.plannedRevenue - i.plannedCost : null;
  return {
    profit,
    plannedProfit,
    margin: profit !== null && i.actualRevenue ? (profit / i.actualRevenue) * 100 : null,
    showRate: i.actualAttendance !== null && i.ticketsSold ? pct(i.actualAttendance, i.ticketsSold) : null,
    costPerAttendee: i.actualCost !== null && i.actualAttendance ? safeDiv(i.actualCost, i.actualAttendance) : null,
    revenuePerAttendee: i.actualRevenue !== null && i.actualAttendance ? safeDiv(i.actualRevenue, i.actualAttendance) : null,
    responseRate: i.surveyInvites ? pct(surveyResponses, i.surveyInvites) : null,
    rows: [
      { label: 'Attendance', planned: i.plannedAttendance, actual: i.actualAttendance, higherIsBetter: true },
      { label: 'Revenue', planned: i.plannedRevenue, actual: i.actualRevenue, higherIsBetter: true },
      { label: 'Costs', planned: i.plannedCost, actual: i.actualCost, higherIsBetter: false },
      { label: 'Profit', planned: plannedProfit, actual: profit, higherIsBetter: true },
    ] as PlanActual[],
  };
}
