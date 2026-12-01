/** Advanced Event Budget Planner engine. */
import { parseISODate } from '@/lib/format';
import { daysBetween } from './dates';
import { n, pct, sum } from './common';

export interface BudgetItem {
  id: string;
  category: string;
  description: string;
  estimated: number;
  actual: number | null;
  paid: number;
  dueDate: string;
  supplier: string;
  notes: string;
}

export interface BudgetCategorySummary {
  category: string;
  estimated: number;
  actual: number;
  projected: number;
  paid: number;
  outstanding: number;
  variance: number; // projected − estimated (positive = over)
  over: boolean;
}

export interface BudgetSummary {
  plannedBudget: number; // total of estimates, or the event budget if set
  totalEstimated: number;
  actualSpend: number;
  projectedFinal: number;
  remaining: number;
  outstanding: number;
  totalPaid: number;
  variance: number;
  percentUsed: number | null;
  overBudget: boolean;
  categories: BudgetCategorySummary[];
  upcoming: (BudgetItem & { daysUntilDue: number; outstanding: number })[];
  overdue: (BudgetItem & { daysUntilDue: number; outstanding: number })[];
  warnings: string[];
}

/** Projected cost of a line: its actual once known, otherwise its estimate. */
export function projectedCost(i: BudgetItem): number {
  return i.actual !== null && i.actual !== undefined && Number.isFinite(i.actual) ? i.actual : n(i.estimated);
}

/** Amount still to pay against a line, never negative. */
export function outstandingFor(i: BudgetItem): number {
  return Math.max(0, projectedCost(i) - n(i.paid));
}

export function summariseBudget(items: BudgetItem[], eventBudget: number | null, today: Date, upcomingWindowDays = 30): BudgetSummary {
  const totalEstimated = sum(items.map((i) => i.estimated));
  const actualSpend = sum(items.map((i) => i.actual ?? 0));
  const projectedFinal = sum(items.map(projectedCost));
  const totalPaid = sum(items.map((i) => i.paid));
  const outstanding = sum(items.map(outstandingFor));
  const planned = eventBudget && eventBudget > 0 ? eventBudget : totalEstimated;

  const cats = new Map<string, BudgetCategorySummary>();
  for (const i of items) {
    const key = i.category.trim() || 'Uncategorised';
    const c = cats.get(key) ?? { category: key, estimated: 0, actual: 0, projected: 0, paid: 0, outstanding: 0, variance: 0, over: false };
    c.estimated += n(i.estimated);
    c.actual += n(i.actual ?? 0);
    c.projected += projectedCost(i);
    c.paid += n(i.paid);
    c.outstanding += outstandingFor(i);
    cats.set(key, c);
  }
  const categories = [...cats.values()].map((c) => ({ ...c, variance: c.projected - c.estimated, over: c.projected > c.estimated + 0.005 }));

  const withDue = items
    .filter((i) => outstandingFor(i) > 0 && parseISODate(i.dueDate))
    .map((i) => ({ ...i, daysUntilDue: daysBetween(today, parseISODate(i.dueDate)!), outstanding: outstandingFor(i) }))
    .sort((a, b) => a.daysUntilDue - b.daysUntilDue);

  const warnings: string[] = [];
  const overBudget = projectedFinal > planned + 0.005 && planned > 0;
  if (overBudget) warnings.push('Projected spend is above your planned budget.');
  for (const c of categories) if (c.over) warnings.push(`${c.category} is projected to exceed its estimate.`);
  for (const i of items) if (n(i.paid) > projectedCost(i) + 0.005) warnings.push(`"${i.description || i.category}" has been paid more than its cost — check for an overpayment or a missing actual cost.`);

  return {
    plannedBudget: planned,
    totalEstimated,
    actualSpend,
    projectedFinal,
    remaining: planned - projectedFinal,
    outstanding,
    totalPaid,
    variance: projectedFinal - planned,
    percentUsed: pct(projectedFinal, planned),
    overBudget,
    categories,
    upcoming: withDue.filter((i) => i.daysUntilDue >= 0 && i.daysUntilDue <= upcomingWindowDays),
    overdue: withDue.filter((i) => i.daysUntilDue < 0),
    warnings,
  };
}

export const DEFAULT_BUDGET_CATEGORIES = [
  'Venue', 'Catering', 'Staffing', 'Marketing', 'Equipment & AV', 'Entertainment', 'Speakers',
  'Insurance', 'Décor & signage', 'Transport', 'Printing', 'Ticketing fees', 'Contingency', 'Other',
];
