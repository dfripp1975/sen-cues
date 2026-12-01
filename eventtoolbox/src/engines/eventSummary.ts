/**
 * Derived event dashboard figures. Everything is computed from the project's
 * shared data, so changing (say) the ticket price updates every forecast.
 */
import type { EventProject } from '@/storage/types';
import { parseISODate } from '@/lib/format';
import { daysBetween } from './dates';
import { summariseBudget } from './budget';
import { analyseTasks } from './tasks';
import { breakEven } from './finance';

export interface Deadline { date: string; label: string; kind: 'task' | 'payment'; daysAway: number }

export interface EventSummary {
  daysUntil: number | null;
  expectedTicketRevenue: number | null;
  otherRevenue: number | null;
  estimatedExpenses: number | null;
  projectedProfit: number | null;
  breakEvenAttendance: number | null;
  breakEvenNote: string | null;
  ticketsSold: number;
  percentSold: number | null;
  remainingInventory: number | null;
  budgetUtilisation: number | null;
  outstandingTasks: number;
  planningProgress: number | null;
  deadlines: Deadline[];
  overdueCount: number;
}

export function summariseEvent(p: EventProject, today: Date): EventSummary {
  const ev = parseISODate(p.startDate);
  const ticketsSold = p.salesRecords.reduce((a, r) => a + (Number.isFinite(r.sold) ? r.sold : 0), 0);
  const expectedTicketRevenue = p.ticketPrice !== null && p.expectedAttendance !== null ? p.ticketPrice * p.expectedAttendance : null;
  const budget = summariseBudget(p.budgetItems, p.budget, today, 30);
  const estimatedExpenses = p.budgetItems.length ? budget.projectedFinal : p.budget;
  const revenue = expectedTicketRevenue !== null || p.otherRevenue !== null ? (expectedTicketRevenue ?? 0) + (p.otherRevenue ?? 0) : null;
  const projectedProfit = revenue !== null && estimatedExpenses !== null ? revenue - estimatedExpenses : null;

  // Break-even uses saved Event Profit Calculator variable cost if available.
  const profitTool = p.toolData['event-profit-calculator'] as { variableCostPerAttendee?: number | null } | undefined;
  let breakEvenAttendance: number | null = null;
  let breakEvenNote: string | null = null;
  if (p.ticketPrice && estimatedExpenses !== null) {
    const be = breakEven({ fixedCosts: estimatedExpenses, ticketPrice: p.ticketPrice, variableCostPerAttendee: profitTool?.variableCostPerAttendee ?? 0, otherRevenue: p.otherRevenue ?? 0, sellableCapacity: p.capacity });
    if (be.breakEvenTickets.ok) breakEvenAttendance = be.breakEvenTickets.value;
    else breakEvenNote = 'Not achievable at this price';
    if (be.exceedsCapacity) breakEvenNote = 'Above capacity';
  }

  const tasks = analyseTasks(p.tasks, today, 30);
  const deadlines: Deadline[] = [
    ...p.tasks.filter((t) => t.status !== 'done' && parseISODate(t.due)).map((t) => ({ date: t.due, label: t.title || 'Untitled task', kind: 'task' as const, daysAway: daysBetween(today, parseISODate(t.due)!) })),
    ...[...budget.overdue, ...budget.upcoming].map((b) => ({ date: b.dueDate, label: `Pay ${b.supplier || b.description || b.category}`, kind: 'payment' as const, daysAway: b.daysUntilDue })),
  ]
    .filter((d) => d.daysAway <= 30)
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    daysUntil: ev ? daysBetween(today, ev) : null,
    expectedTicketRevenue,
    otherRevenue: p.otherRevenue,
    estimatedExpenses,
    projectedProfit,
    breakEvenAttendance,
    breakEvenNote,
    ticketsSold,
    percentSold: p.capacity ? (ticketsSold / p.capacity) * 100 : null,
    remainingInventory: p.capacity !== null ? Math.max(0, p.capacity - ticketsSold) : null,
    budgetUtilisation: budget.percentUsed,
    outstandingTasks: tasks.total - tasks.done,
    planningProgress: tasks.progressPercent,
    deadlines,
    overdueCount: deadlines.filter((d) => d.daysAway < 0).length,
  };
}
