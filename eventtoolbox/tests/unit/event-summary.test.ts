import { describe, expect, it } from 'vitest';
import { summariseEvent } from '@/engines/eventSummary';
import { blankProject } from '@/storage/migrations';

describe('Event dashboard summary (shared project data)', () => {
  const today = new Date(2026, 5, 1);
  const base = { ...blankProject('e', 0), startDate: '2026-06-21', capacity: 300, expectedAttendance: 240, ticketPrice: 40, budget: 6000, otherRevenue: 500 };
  it('derives revenue, profit and break-even from event details', () => {
    const s = summariseEvent(base, today);
    expect(s.daysUntil).toBe(20);
    expect(s.expectedTicketRevenue).toBe(9600);
    expect(s.projectedProfit).toBe(4100);
    expect(s.breakEvenAttendance).toBe(138); // (6000 - 500) / 40 = 137.5 → 138
  });
  it('updates when the ticket price changes', () => {
    expect(summariseEvent({ ...base, ticketPrice: 50 }, today).projectedProfit).toBe(6500);
  });
  it('uses projected budget lines and counts sales and tasks', () => {
    const s = summariseEvent({
      ...base,
      budgetItems: [{ id: 'b', category: 'Venue', description: '', estimated: 5000, actual: 7000, paid: 0, dueDate: '2026-06-05', supplier: 'Hall', notes: '' }],
      salesRecords: [{ id: 's', date: '2026-05-01', sold: 75 }],
      tasks: [{ id: 't', title: 'A', workstream: '', owner: '', start: '', due: '2026-05-30', status: 'todo', priority: 'high', dependsOn: [], notes: '' }, { id: 'u', title: 'B', workstream: '', owner: '', start: '', due: '', status: 'done', priority: 'low', dependsOn: [], notes: '' }],
    }, today);
    expect(s.estimatedExpenses).toBe(7000);
    expect(s.ticketsSold).toBe(75);
    expect(s.percentSold).toBe(25);
    expect(s.remainingInventory).toBe(225);
    expect(s.planningProgress).toBe(50);
    expect(s.overdueCount).toBe(1);
    expect(s.deadlines.map((d) => d.kind)).toEqual(['task', 'payment']);
  });
  it('returns nulls, not NaN, for an empty project', () => {
    const s = summariseEvent(blankProject('x', 0), today);
    expect(s.daysUntil).toBeNull();
    expect(s.projectedProfit).toBeNull();
    expect(s.percentSold).toBeNull();
  });
});
