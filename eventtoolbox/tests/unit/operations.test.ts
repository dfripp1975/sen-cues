import { describe, expect, it } from 'vitest';
import { calculateAttendance, calculateCatering, calculateStaffing } from '@/engines/operations';
import { countdown, workingDaysBetween } from '@/engines/dates';
import { scoreReadiness, READINESS_ITEMS } from '@/engines/readiness';

describe('Catering', () => {
  it('computes totals with service charge and VAT', () => {
    const r = calculateCatering({ guests: 100, foodPerHead: 20, drinksPerHead: 5, overagePercent: 0, staffCount: 4, staffHours: 6, staffRate: 12.5, equipmentHire: 200, deliveryAndSetup: 100, serviceChargePercent: 10, vatPercent: 20, pricesIncludeVat: false });
    expect(r.food).toBe(2000);
    expect(r.drinks).toBe(500);
    expect(r.staff).toBe(300);
    expect(r.subtotal).toBe(3100);
    expect(r.serviceCharge).toBe(250);
    expect(r.vat).toBe(670);
    expect(r.total).toBe(4020);
    expect(r.perHead).toBe(40.2);
  });
  it('per head is null for zero guests', () => {
    const r = calculateCatering({ guests: 0, foodPerHead: 20, drinksPerHead: 5, overagePercent: 0, staffCount: 0, staffHours: 0, staffRate: 0, equipmentHire: 0, deliveryAndSetup: 0, serviceChargePercent: 0, vatPercent: 0, pricesIncludeVat: true });
    expect(r.perHead).toBeNull();
    expect(r.issues.some((i) => i.level === 'error')).toBe(true);
  });
});

describe('Staffing', () => {
  it('applies overtime, on-costs and contingency', () => {
    const r = calculateStaffing({
      roles: [{ id: 'a', role: 'Steward', count: 2, hours: 10, rate: 12, expensesPerPerson: 10 }],
      onCostPercent: 10, overtimeThresholdHours: 8, overtimeMultiplier: 1.5, contingencyPercent: 0, attendees: 100,
    });
    // base 2×8×12=192, OT 2×2×12×1.5=72, on-costs 26.4, expenses 20
    expect(r.pay).toBe(264);
    expect(r.onCosts).toBeCloseTo(26.4, 9);
    expect(r.total).toBeCloseTo(310.4, 9);
    expect(r.perAttendee).toBeCloseTo(3.104, 9);
    expect(r.totalHours).toBe(20);
  });
  it('flags negative values', () => {
    const r = calculateStaffing({ roles: [{ id: 'a', role: 'X', count: -1, hours: 1, rate: 1, expensesPerPerson: 0 }], onCostPercent: 0, overtimeThresholdHours: 0, overtimeMultiplier: 1, contingencyPercent: 0, attendees: 0 });
    expect(r.issues.some((i) => i.level === 'error')).toBe(true);
    expect(r.perAttendee).toBeNull();
  });
});

describe('Attendance', () => {
  it('applies show rates', () => {
    const r = calculateAttendance({ paidTickets: 200, paidShowRate: 90, freeRegistrations: 100, freeShowRate: 50, complimentary: 10, compShowRate: 80, expectedWalkIns: 12, capacity: 400, audienceReach: 0, conversionPercent: 0, remainingSalesPercent: 0 });
    expect(r.expected).toBe(180 + 50 + 8 + 12);
    expect(r.overCapacity).toBe(false);
    expect(r.low).toBeLessThanOrEqual(r.expected);
    expect(r.high).toBeGreaterThanOrEqual(r.expected);
  });
  it('rejects percentages over 100', () => {
    const r = calculateAttendance({ paidTickets: 1, paidShowRate: 120, freeRegistrations: 0, freeShowRate: 0, complimentary: 0, compShowRate: 0, expectedWalkIns: 0, capacity: 0, audienceReach: 0, conversionPercent: 0, remainingSalesPercent: 0 });
    expect(r.issues.some((i) => i.level === 'error')).toBe(true);
  });
});

describe('Countdown & dates', () => {
  it('counts days and working days', () => {
    const today = new Date(2026, 0, 5); // Monday 5 Jan 2026
    const r = countdown({ eventDate: '2026-01-19', today });
    expect(r.days).toBe(14);
    expect(r.weeks).toBe(2);
    expect(r.workingDays).toBe(10);
  });
  it('excludes holidays from working days', () => {
    expect(workingDaysBetween(new Date(2026, 0, 5), new Date(2026, 0, 9), ['2026-01-07'])).toBe(3);
  });
  it('rejects invalid dates', () => {
    expect(countdown({ eventDate: '2026-02-30', today: new Date() }).valid).toBe(false);
    expect(countdown({ eventDate: 'tomorrow', today: new Date() }).valid).toBe(false);
  });
  it('detects past events', () => {
    expect(countdown({ eventDate: '2020-01-01', today: new Date(2026, 0, 1) }).isPast).toBe(true);
  });
});

describe('Readiness', () => {
  it('scores all-yes as 100 and green', () => {
    const all = Object.fromEntries(READINESS_ITEMS.map((i) => [i.id, 'yes' as const]));
    const r = scoreReadiness(all);
    expect(r.score).toBe(100);
    expect(r.status).toBe('green');
  });
  it('caps status when critical items are outstanding', () => {
    const all = Object.fromEntries(READINESS_ITEMS.map((i) => [i.id, 'yes' as const]));
    all['s1'] = 'no' as never;
    expect(scoreReadiness(all).status).toBe('amber');
  });
  it('excludes not-applicable items', () => {
    const r = scoreReadiness({ v1: 'na' });
    expect(r.answered).toBe(1);
    expect(r.score).toBe(0);
  });
  it('returns none with no answers', () => {
    expect(scoreReadiness({}).status).toBe('none');
  });
});
