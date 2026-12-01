import { describe, expect, it } from 'vitest';
import { summariseBudget, BudgetItem } from '@/engines/budget';
import { forecastSales } from '@/engines/forecast';
import { cashFlow } from '@/engines/cashflow';
import { generateTimeline } from '@/engines/timeline';
import { durationOf, findOverlaps, retimeItem, RunItem, moveItem } from '@/engines/runsheet';
import { buildCampaign } from '@/engines/campaign';
import { analyseTasks, hasCycle, Task } from '@/engines/tasks';
import { nps, satisfaction, variance } from '@/engines/report';

const item = (o: Partial<BudgetItem>): BudgetItem => ({ id: Math.random().toString(), category: 'Venue', description: '', estimated: 0, actual: null, paid: 0, dueDate: '', supplier: '', notes: '', ...o });

describe('Budget', () => {
  const today = new Date(2026, 5, 1);
  it('projects using actuals where known', () => {
    const s = summariseBudget([item({ estimated: 1000, actual: 1200, paid: 500 }), item({ category: 'Catering', estimated: 800 })], 2500, today);
    expect(s.projectedFinal).toBe(2000);
    expect(s.actualSpend).toBe(1200);
    expect(s.outstanding).toBe(1500);
    expect(s.remaining).toBe(500);
    expect(s.categories.find((c) => c.category === 'Venue')!.over).toBe(true);
    expect(s.overBudget).toBe(false);
  });
  it('flags overall overspend and overdue payments', () => {
    const s = summariseBudget([item({ estimated: 3000, dueDate: '2026-05-20' }), item({ estimated: 100, dueDate: '2026-06-10' })], 2500, today);
    expect(s.overBudget).toBe(true);
    expect(s.overdue).toHaveLength(1);
    expect(s.upcoming).toHaveLength(1);
  });
  it('handles empty budgets without NaN', () => {
    const s = summariseBudget([], null, today);
    expect(s.percentUsed).toBeNull();
    expect(s.projectedFinal).toBe(0);
  });
});

describe('Forecast', () => {
  const today = new Date(2026, 5, 15);
  const records = Array.from({ length: 15 }, (_, i) => ({ id: String(i), date: `2026-06-${String(i + 1).padStart(2, '0')}`, sold: 10 }));
  it('projects linear pace', () => {
    const r = forecastSales({ records, eventDate: '2026-06-25', capacity: 1000, today, paceWindowDays: 14, surgeMultiplier: 1, surgeDays: 0 });
    expect(r.soldToDate).toBe(150);
    expect(r.recentDailyPace).toBe(10);
    expect(r.forecastExpected).toBe(250);
    expect(r.forecastLow).toBeLessThanOrEqual(r.forecastExpected);
    expect(r.forecastHigh).toBeGreaterThanOrEqual(r.forecastExpected);
  });
  it('caps at capacity and finds a sell-out date', () => {
    const r = forecastSales({ records, eventDate: '2026-06-25', capacity: 200, today, paceWindowDays: 14, surgeMultiplier: 1, surgeDays: 0 });
    expect(r.forecastExpected).toBe(200);
    expect(r.sellOutDate).toBe('2026-06-20');
  });
  it('merges duplicate dates and ignores future records', () => {
    const r = forecastSales({ records: [{ id: 'a', date: '2026-06-10', sold: 5 }, { id: 'b', date: '2026-06-10', sold: 5 }, { id: 'c', date: '2026-07-01', sold: 99 }], eventDate: '2026-06-25', capacity: 0, today, paceWindowDays: 14, surgeMultiplier: 1, surgeDays: 0 });
    expect(r.soldToDate).toBe(10);
    expect(r.issues.length).toBeGreaterThan(0);
  });
  it('flags an invalid event date', () => {
    const r = forecastSales({ records, eventDate: 'nope', capacity: 0, today, paceWindowDays: 14, surgeMultiplier: 1, surgeDays: 0 });
    expect(r.issues.some((i) => i.level === 'error')).toBe(true);
  });
});

describe('Cash flow', () => {
  it('detects a negative balance', () => {
    const r = cashFlow([
      { id: '1', date: '2026-03-02', description: 'Venue deposit', type: 'out', amount: 2000, status: 'paid' },
      { id: '2', date: '2026-03-20', description: 'Ticket payout', type: 'in', amount: 3000, status: 'expected' },
    ], 1000, 'week');
    expect(r.lowestBalance).toBe(-1000);
    expect(r.firstNegativeDate).toBe('2026-03-02');
    expect(r.closingBalance).toBe(2000);
    expect(r.periods[r.periods.length - 1].closing).toBe(2000);
  });
});

describe('Timeline', () => {
  it('compresses when lead time is short', () => {
    const r = generateTimeline({ eventDate: '2026-09-01', startDate: '2026-07-01', scale: 'medium', hasTicketing: true, hasCatering: true, hasSpeakers: false, hasExhibitors: false, hasSponsors: false, hasAlcohol: false, isOutdoor: false, hasVolunteers: false });
    expect(r.valid).toBe(true);
    expect(r.compressionRatio).toBeLessThan(1);
    expect(r.tasks.every((t) => t.dueDate >= '2026-07-01')).toBe(true);
    expect(r.tasks.some((t) => t.key === 'speakers-invite')).toBe(false);
  });
  it('rejects event before start', () => {
    expect(generateTimeline({ eventDate: '2026-01-01', startDate: '2026-02-01', scale: 'small', hasTicketing: false, hasCatering: false, hasSpeakers: false, hasExhibitors: false, hasSponsors: false, hasAlcohol: false, isOutdoor: false, hasVolunteers: false }).valid).toBe(false);
  });
});

const ri = (o: Partial<RunItem>): RunItem => ({ id: Math.random().toString(), day: 1, phase: 'live', start: '09:00', end: '10:00', activity: 'A', location: 'Hall', responsible: '', department: '', equipment: '', notes: '', status: 'planned', fixed: false, ...o });

describe('Run sheet', () => {
  it('calculates durations including over midnight', () => {
    expect(durationOf({ start: '09:00', end: '10:30' })).toBe(90);
    expect(durationOf({ start: '23:00', end: '01:00' })).toBe(120);
    expect(durationOf({ start: 'x', end: '01:00' })).toBeNull();
  });
  it('flags overlaps at the same location only', () => {
    const a = ri({ id: 'a' });
    const b = ri({ id: 'b', start: '09:30', end: '10:30' });
    const c = ri({ id: 'c', start: '09:30', end: '10:30', location: 'Room 2' });
    const o = findOverlaps([a, b, c]);
    expect(o.has('a')).toBe(true);
    expect(o.has('b')).toBe(true);
    expect(o.has('c')).toBe(false);
  });
  it('cascades later items but preserves fixed ones', () => {
    const items = [ri({ id: 'a' }), ri({ id: 'b', start: '10:00', end: '11:00' }), ri({ id: 'c', start: '11:00', end: '11:30', fixed: true }), ri({ id: 'd', start: '12:00', end: '13:00' })];
    const r = retimeItem(items, 'a', '09:00', '10:15', true);
    expect(r[1].start).toBe('10:15');
    expect(r[1].end).toBe('11:15');
    expect(r[2].start).toBe('11:00');
    expect(r[3].start).toBe('12:15');
    const no = retimeItem(items, 'a', '09:00', '10:15', false);
    expect(no[1].start).toBe('10:00');
  });
  it('moves items', () => {
    expect(moveItem([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(moveItem([1, 2, 3], 0, 5)).toEqual([1, 2, 3]);
  });
});

describe('Campaign', () => {
  it('builds phases, activities and a budget split summing to the total', () => {
    const r = buildCampaign({ eventName: 'Expo', eventDate: '2026-10-10', launchDate: '2026-07-01', venue: 'Hall', audience: 'makers', keyBenefit: 'Meet 50 exhibitors', ticketUrl: '', ticketPrice: '£10', earlyBirdEnds: '2026-08-15', channels: ['email', 'instagram', 'paid_social'], budget: 1000, tone: 'friendly', hashtag: 'expo26' });
    expect(r.valid).toBe(true);
    expect(r.phases.map((p) => p.name)).toContain('Early bird');
    expect(r.activities.length).toBeGreaterThan(5);
    expect(r.budget.reduce((a, b) => a + b.amount, 0)).toBeCloseTo(1000, 9);
    expect(r.activities.every((a) => !a.copy.includes('undefined'))).toBe(true);
  });
  it('requires channels', () => {
    expect(buildCampaign({ eventName: '', eventDate: '2026-10-10', launchDate: '2026-07-01', venue: '', audience: '', keyBenefit: '', ticketUrl: '', ticketPrice: '', earlyBirdEnds: '', channels: [], budget: 0, tone: 'professional', hashtag: '' }).valid).toBe(false);
  });
});

const task = (o: Partial<Task>): Task => ({ id: Math.random().toString(), title: 'T', workstream: 'Ops', owner: '', start: '', due: '', status: 'todo', priority: 'medium', dependsOn: [], notes: '', ...o });

describe('Tasks', () => {
  it('analyses progress, overdue and dependencies', () => {
    const a = task({ id: 'a', due: '2026-01-01', status: 'done' });
    const b = task({ id: 'b', due: '2026-01-01' });
    const c = task({ id: 'c', due: '2026-01-20', dependsOn: ['b'] });
    const r = analyseTasks([a, b, c], new Date(2026, 0, 10));
    expect(r.progressPercent).toBeCloseTo(33.333, 2);
    expect(r.overdue.map((t) => t.id)).toEqual(['b']);
    expect(r.blockedByDependencies[0].task.id).toBe('c');
  });
  it('detects dependency cycles', () => {
    expect(hasCycle([task({ id: 'a', dependsOn: ['b'] }), task({ id: 'b', dependsOn: ['a'] })])).toBe(true);
    expect(hasCycle([task({ id: 'a', dependsOn: ['b'] }), task({ id: 'b' })])).toBe(false);
  });
});

describe('Report', () => {
  it('NPS', () => {
    expect(nps({ promoters: 60, passives: 20, detractors: 20 }).score).toBe(40);
    expect(nps({ promoters: 0, passives: 0, detractors: 0 }).score).toBeNull();
  });
  it('satisfaction', () => {
    const s = satisfaction([0, 0, 10, 20, 20]);
    expect(s.mean).toBe(4.2);
    expect(s.satisfiedPct).toBe(80);
  });
  it('variance respects direction', () => {
    expect(variance({ label: 'Costs', planned: 100, actual: 90, higherIsBetter: false }).good).toBe(true);
    expect(variance({ label: 'Revenue', planned: 100, actual: 90, higherIsBetter: true }).good).toBe(false);
  });
});
