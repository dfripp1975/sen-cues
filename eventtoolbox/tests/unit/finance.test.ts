import { describe, expect, it } from 'vitest';
import { breakEven, calculateBookingFees, calculateProfit, calculateRoi, calculateTicketPricing, netPerTicket, ProfitInput } from '@/engines/finance';
import { round, roundMoney } from '@/lib/format';

const zeroRev = { sponsorship: 0, exhibitor: 0, merchandise: 0, foodBeverage: 0, other: 0 };
const zeroExp = { venue: 0, marketing: 0, staffing: 0, catering: 0, equipment: 0, entertainment: 0, insurance: 0, fixedOther: 0, other: 0 };

function base(over: Partial<ProfitInput> = {}): ProfitInput {
  return {
    capacity: 200, attendancePercent: 100, ticketPrice: 25, complimentary: 0,
    revenue: { ...zeroRev }, expenses: { ...zeroExp, fixedOther: 2000 },
    feePercent: 0, feeFixed: 0, variableCostPerAttendee: 5, contingencyPercent: 0, ...over,
  };
}

describe('Event profit — specification worked example', () => {
  // 200 paid attendees at £25, £2,000 fixed, £5 variable per attendee.
  const r = calculateProfit(base());
  it('produces the expected figures', () => {
    if (!('expected' in r)) throw new Error('unexpected validation failure');
    expect(r.expected.ticketRevenue).toBe(5000);
    expect(r.expected.variableCosts).toBe(1000);
    expect(r.expected.totalExpenses).toBe(3000);
    expect(r.expected.profit).toBe(2000);
    expect(r.expected.margin).toBe(40);
    expect(r.breakEven.breakEvenTickets).toEqual({ ok: true, value: 100 });
    expect(r.breakEven.breakEvenPercentOfCapacity).toBe(50);
  });
});

describe('Event profit — validation and edge cases', () => {
  it('rejects complimentary tickets above capacity', () => {
    const r = calculateProfit(base({ complimentary: 201 }));
    expect('expected' in r).toBe(false);
    expect(r.issues.some((i) => i.field === 'complimentary')).toBe(true);
  });
  it('rejects zero capacity rather than producing NaN', () => {
    const r = calculateProfit(base({ capacity: 0 }));
    expect('expected' in r).toBe(false);
  });
  it('rejects negative values', () => {
    expect('expected' in calculateProfit(base({ ticketPrice: -1 }))).toBe(false);
    expect('expected' in calculateProfit(base({ expenses: { ...zeroExp, venue: -5 } }))).toBe(false);
  });
  it('complimentary tickets reduce paid seats but incur variable costs', () => {
    const r = calculateProfit(base({ complimentary: 20 }));
    if (!('expected' in r)) throw new Error();
    expect(r.sellableCapacity).toBe(180);
    expect(r.expected.paidAttendance).toBe(180);
    expect(r.expected.totalAttendance).toBe(200);
    expect(r.expected.variableCosts).toBe(1000);
    expect(r.expected.ticketRevenue).toBe(4500);
  });
  it('does not double count: total expenses equal the sum of parts', () => {
    const r = calculateProfit(base({ feePercent: 3, feeFixed: 0.5, contingencyPercent: 10, expenses: { ...zeroExp, venue: 1000, marketing: 500 } }));
    if (!('expected' in r)) throw new Error();
    const e = r.expected;
    expect(e.totalExpenses).toBeCloseTo(e.fixedCosts + e.variableCosts + e.processingFees + e.contingency, 9);
    expect(e.fixedCosts).toBe(1500);
    expect(e.contingency).toBeCloseTo((1500 + 1000) * 0.1, 9);
    expect(e.processingFees).toBeCloseTo(200 * (25 * 0.03 + 0.5), 9);
  });
  it('warns when break-even exceeds capacity', () => {
    const r = calculateProfit(base({ expenses: { ...zeroExp, fixedOther: 10000 } }));
    if (!('expected' in r)) throw new Error();
    expect(r.breakEven.exceedsCapacity).toBe(true);
    expect(r.issues.some((i) => i.level === 'warning')).toBe(true);
  });
  it('handles impossible break-even when costs exceed price', () => {
    const r = calculateProfit(base({ ticketPrice: 4 }));
    if (!('expected' in r)) throw new Error();
    expect(r.breakEven.breakEvenTickets.ok).toBe(false);
  });
  it('produces finite results for extremely large values', () => {
    const r = calculateProfit(base({ capacity: 1e7, ticketPrice: 1e5 }));
    if (!('expected' in r)) throw new Error();
    expect(Number.isFinite(r.expected.profit)).toBe(true);
  });
  it('margin is null (not NaN) when revenue is zero', () => {
    const r = calculateProfit(base({ ticketPrice: 0, attendancePercent: 0 }));
    if (!('expected' in r)) throw new Error();
    expect(r.expected.margin).toBeNull();
  });
  it('scenarios order conservative ≤ expected ≤ optimistic', () => {
    const r = calculateProfit(base({ attendancePercent: 70 }));
    if (!('expected' in r)) throw new Error();
    expect(r.conservative.paidAttendance).toBeLessThanOrEqual(r.expected.paidAttendance);
    expect(r.expected.paidAttendance).toBeLessThanOrEqual(r.optimistic.paidAttendance);
    expect(r.fullCapacity.paidAttendance).toBe(200);
  });
  it('handles decimal prices with consistent rounding', () => {
    const r = calculateProfit(base({ ticketPrice: 12.345, capacity: 3 }));
    if (!('expected' in r)) throw new Error();
    expect(roundMoney(r.expected.ticketRevenue)).toBe(37.04);
  });
});

describe('Break-even', () => {
  it('includes other revenue and contingency', () => {
    const r = breakEven({ fixedCosts: 1000, ticketPrice: 20, variableCostPerAttendee: 0, otherRevenue: 400 });
    expect(r.breakEvenTickets).toEqual({ ok: true, value: 30 });
    const c = breakEven({ fixedCosts: 1000, ticketPrice: 20, variableCostPerAttendee: 0, contingencyPercent: 10 });
    expect(c.breakEvenTickets).toEqual({ ok: true, value: 55 });
  });
  it('returns 0 when other revenue covers costs', () => {
    expect(breakEven({ fixedCosts: 100, ticketPrice: 10, variableCostPerAttendee: 1, otherRevenue: 500 }).breakEvenTickets).toEqual({ ok: true, value: 0 });
  });
  it('rounds up partial tickets', () => {
    expect(breakEven({ fixedCosts: 1001, ticketPrice: 10, variableCostPerAttendee: 0 }).breakEvenTickets).toEqual({ ok: true, value: 101 });
  });
});

describe('Ticket pricing', () => {
  it('break-even price with no fees or VAT equals cost per ticket', () => {
    const r = calculateTicketPricing({ fixedCosts: 2000, variableCostPerAttendee: 5, expectedPaidTickets: 200, targetProfit: 2000, targetMarginPercent: 40, feePercent: 0, feeFixed: 0, vatPercent: 0, otherRevenue: 0 });
    expect(r.breakEvenPrice.ok && round(r.breakEvenPrice.value.gross)).toBe(15);
    expect(r.targetProfitPrice.ok && round(r.targetProfitPrice.value.gross)).toBe(25);
    expect(r.targetMarginPrice.ok && round(r.targetMarginPrice.value.gross)).toBe(25);
  });
  it('gross price with VAT and fees nets the required amount', () => {
    const r = calculateTicketPricing({ fixedCosts: 2000, variableCostPerAttendee: 5, expectedPaidTickets: 200, targetProfit: 0, targetMarginPercent: 0, feePercent: 3, feeFixed: 0.3, vatPercent: 20, otherRevenue: 0 });
    if (!r.breakEvenPrice.ok) throw new Error();
    const net = netPerTicket(r.breakEvenPrice.value.gross, 3, 0.3, 20);
    expect(net).toBeCloseTo(15, 9);
  });
  it('rejects zero expected tickets', () => {
    const r = calculateTicketPricing({ fixedCosts: 1, variableCostPerAttendee: 1, expectedPaidTickets: 0, targetProfit: 0, targetMarginPercent: 0, feePercent: 0, feeFixed: 0, vatPercent: 0, otherRevenue: 0 });
    expect(r.issues.some((i) => i.level === 'error')).toBe(true);
  });
  it('reports impossible margins', () => {
    const r = calculateTicketPricing({ fixedCosts: 100, variableCostPerAttendee: 1, expectedPaidTickets: 10, targetProfit: 0, targetMarginPercent: 99, feePercent: 5, feeFixed: 0, vatPercent: 0, otherRevenue: 0 });
    expect(r.targetMarginPrice.ok).toBe(false);
  });
});

describe('ROI', () => {
  it('calculates ROI including lead value', () => {
    const r = calculateRoi({ totalInvestment: 10000, directRevenue: 8000, leads: 50, valuePerLead: 100, otherValue: 0, attendees: 200 });
    expect(r.totalReturn).toBe(13000);
    expect(r.roiPercent).toBe(30);
    expect(r.costPerAttendee).toBe(50);
    expect(r.costPerLead).toBe(200);
    expect(r.directOnlyRoi).toBe(-20);
  });
  it('returns null ROI for zero investment', () => {
    expect(calculateRoi({ totalInvestment: 0, directRevenue: 1, leads: 0, valuePerLead: 0, otherValue: 0, attendees: 0 }).roiPercent).toBeNull();
  });
});

describe('Booking fees', () => {
  const b = { ticketPrice: 20, quantity: 100, platformPercent: 6.95, platformFixed: 0.59, paymentPercent: 0, paymentFixed: 0, vatOnFeesPercent: 0 };
  it('absorbing fees reduces organiser income', () => {
    const r = calculateBookingFees({ ...b, mode: 'absorb' });
    expect(r.buyerPays).toBe(20);
    expect(roundMoney(r.feesPerTicket)).toBe(1.98);
    expect(roundMoney(r.organiserReceives)).toBe(18.02);
  });
  it('passing on fees lets organiser receive the full price', () => {
    const r = calculateBookingFees({ ...b, mode: 'pass', vatOnFeesPercent: 20 });
    expect(r.organiserReceives).toBeCloseTo(20, 9);
    expect(r.buyerPays).toBeGreaterThan(20);
  });
});
