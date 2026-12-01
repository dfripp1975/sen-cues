/**
 * Event finance engine — shared by the Event Profit, Break-Even, Ticket
 * Pricing, ROI and Booking Fee calculators and the event workspace overview.
 *
 * Conventions:
 * - All money values are in the event's currency, rounded only for display
 *   (and in tests via `roundMoney`).
 * - Ticket prices are the price the organiser receives before processing
 *   fees, excluding VAT, unless a function says otherwise.
 * - Contingency is a percentage of fixed + variable costs. It is NOT applied
 *   to ticket processing fees (those scale with sales instead).
 */
import { Issue, Maybe, clamp, hasErrors, n, pct, requireNonNegative, safeDiv, sum } from './common';

// ---------------------------------------------------------------- break-even

export interface BreakEvenInput {
  fixedCosts: number;
  ticketPrice: number;
  variableCostPerAttendee: number;
  /** Processing fee as a % of ticket price, borne by organiser. */
  feePercent?: number;
  /** Fixed processing fee per paid ticket, borne by organiser. */
  feeFixed?: number;
  /** Revenue that does not depend on tickets (sponsorship etc.). */
  otherRevenue?: number;
  /** Complimentary attendees who still incur variable costs. */
  complimentary?: number;
  /** Contingency % applied to fixed and variable costs. */
  contingencyPercent?: number;
  /** Paid tickets available (capacity minus complimentary). */
  sellableCapacity?: number | null;
}

export interface BreakEvenResult {
  contributionPerTicket: number;
  breakEvenTickets: Maybe<number>;
  breakEvenPercentOfCapacity: number | null;
  exceedsCapacity: boolean;
  breakEvenRevenue: number | null;
}

export function breakEven(input: BreakEvenInput): BreakEvenResult {
  const c = 1 + n(input.contingencyPercent) / 100;
  const price = n(input.ticketPrice);
  const feePerTicket = price * (n(input.feePercent) / 100) + n(input.feeFixed);
  const contribution = price - feePerTicket - n(input.variableCostPerAttendee) * c;
  const fixedSide =
    n(input.fixedCosts) * c + n(input.variableCostPerAttendee) * n(input.complimentary) * c - n(input.otherRevenue);

  let tickets: Maybe<number>;
  if (fixedSide <= 0) {
    tickets = { ok: true, value: 0 };
  } else if (contribution <= 0) {
    tickets = {
      ok: false,
      reason:
        'Each ticket costs as much as or more than it earns once variable costs and fees are included, so no number of ticket sales reaches break-even. Raise the ticket price or reduce per-attendee costs.',
    };
  } else {
    // Small epsilon avoids 100.0000000001 rounding up to 101.
    tickets = { ok: true, value: Math.ceil(fixedSide / contribution - 1e-9) };
  }

  const cap = input.sellableCapacity;
  const beTickets = tickets.ok ? tickets.value : null;
  return {
    contributionPerTicket: contribution,
    breakEvenTickets: tickets,
    breakEvenPercentOfCapacity: beTickets !== null && cap ? pct(beTickets, cap) : null,
    exceedsCapacity: beTickets !== null && cap != null && beTickets > cap,
    breakEvenRevenue: beTickets !== null ? beTickets * price : null,
  };
}

// ------------------------------------------------------------ event profit

export interface ProfitInput {
  capacity: number;
  attendancePercent: number; // of sellable (paid) capacity
  ticketPrice: number;
  complimentary: number;
  revenue: {
    sponsorship: number;
    exhibitor: number;
    merchandise: number;
    foodBeverage: number;
    other: number;
  };
  expenses: {
    venue: number;
    marketing: number;
    staffing: number;
    catering: number;
    equipment: number;
    entertainment: number;
    insurance: number;
    fixedOther: number;
    other: number;
  };
  feePercent: number; // ticket processing fee %, borne by organiser
  feeFixed: number; // per paid ticket
  variableCostPerAttendee: number;
  contingencyPercent: number;
  /** Scenario attendance percentages; defaults derived from expected. */
  conservativePercent?: number | null;
  optimisticPercent?: number | null;
}

export interface ProfitSnapshot {
  attendancePercent: number;
  paidAttendance: number;
  totalAttendance: number;
  ticketRevenue: number;
  additionalRevenue: number;
  totalRevenue: number;
  fixedCosts: number;
  variableCosts: number;
  processingFees: number;
  contingency: number;
  totalExpenses: number;
  profit: number;
  margin: number | null;
}

export interface ProfitResult {
  issues: Issue[];
  sellableCapacity: number;
  expected: ProfitSnapshot;
  conservative: ProfitSnapshot;
  optimistic: ProfitSnapshot;
  fullCapacity: ProfitSnapshot;
  breakEven: BreakEvenResult;
  sensitivity: { label: string; profit: number }[];
  priceSensitivity: { price: number; profit: number }[];
}

export function validateProfit(input: ProfitInput): Issue[] {
  const issues: Issue[] = [];
  if (!(n(input.capacity) > 0)) issues.push({ field: 'capacity', level: 'error', message: 'Enter an event capacity greater than zero.' });
  if (n(input.complimentary) > n(input.capacity))
    issues.push({ field: 'complimentary', level: 'error', message: 'Complimentary tickets cannot exceed event capacity.' });
  if (n(input.attendancePercent) < 0 || n(input.attendancePercent) > 100)
    issues.push({ field: 'attendancePercent', level: 'error', message: 'Expected attendance must be between 0% and 100%.' });
  if (!Number.isInteger(n(input.capacity)) || !Number.isInteger(n(input.complimentary)))
    issues.push({ level: 'warning', message: 'Capacity and complimentary tickets are treated as whole people.' });
  requireNonNegative(issues, 'ticketPrice', 'Ticket price', input.ticketPrice);
  requireNonNegative(issues, 'complimentary', 'Complimentary tickets', input.complimentary);
  requireNonNegative(issues, 'variableCostPerAttendee', 'Variable cost per attendee', input.variableCostPerAttendee);
  requireNonNegative(issues, 'contingencyPercent', 'Contingency', input.contingencyPercent);
  requireNonNegative(issues, 'feePercent', 'Processing fee %', input.feePercent);
  requireNonNegative(issues, 'feeFixed', 'Processing fee per ticket', input.feeFixed);
  for (const [k, v] of Object.entries(input.revenue)) requireNonNegative(issues, `revenue.${k}`, 'Revenue values', v);
  for (const [k, v] of Object.entries(input.expenses)) requireNonNegative(issues, `expenses.${k}`, 'Expense values', v);
  return issues;
}

function fixedCostsOf(e: ProfitInput['expenses']): number {
  return sum([e.venue, e.marketing, e.staffing, e.catering, e.equipment, e.entertainment, e.insurance, e.fixedOther, e.other]);
}

export function profitSnapshot(input: ProfitInput, attendancePercent: number, priceOverride?: number): ProfitSnapshot {
  const capacity = Math.floor(n(input.capacity));
  const comp = Math.floor(n(input.complimentary));
  const sellable = Math.max(0, capacity - comp);
  const p = clamp(n(attendancePercent), 0, 100);
  const paid = Math.floor((sellable * p) / 100 + 1e-9);
  const total = paid + comp;
  const price = priceOverride ?? n(input.ticketPrice);
  const ticketRevenue = paid * price;
  const additional = sum(Object.values(input.revenue));
  const fixed = fixedCostsOf(input.expenses);
  const variable = total * n(input.variableCostPerAttendee);
  const fees = paid * (price * (n(input.feePercent) / 100) + n(input.feeFixed));
  const contingency = (fixed + variable) * (n(input.contingencyPercent) / 100);
  const totalExpenses = fixed + variable + fees + contingency;
  const totalRevenue = ticketRevenue + additional;
  const profit = totalRevenue - totalExpenses;
  return {
    attendancePercent: p,
    paidAttendance: paid,
    totalAttendance: total,
    ticketRevenue,
    additionalRevenue: additional,
    totalRevenue,
    fixedCosts: fixed,
    variableCosts: variable,
    processingFees: fees,
    contingency,
    totalExpenses,
    profit,
    margin: totalRevenue > 0 ? (profit / totalRevenue) * 100 : null,
  };
}

export function calculateProfit(input: ProfitInput): ProfitResult | { issues: Issue[] } {
  const issues = validateProfit(input);
  if (hasErrors(issues)) return { issues };
  const expectedPct = n(input.attendancePercent);
  const consPct = input.conservativePercent ?? Math.round(expectedPct * 0.8 * 10) / 10;
  const optPct = input.optimisticPercent ?? Math.min(100, Math.round(expectedPct * 1.15 * 10) / 10);
  const sellable = Math.max(0, Math.floor(n(input.capacity)) - Math.floor(n(input.complimentary)));

  const be = breakEven({
    fixedCosts: fixedCostsOf(input.expenses),
    ticketPrice: input.ticketPrice,
    variableCostPerAttendee: input.variableCostPerAttendee,
    feePercent: input.feePercent,
    feeFixed: input.feeFixed,
    otherRevenue: sum(Object.values(input.revenue)),
    complimentary: input.complimentary,
    contingencyPercent: input.contingencyPercent,
    sellableCapacity: sellable,
  });
  if (be.exceedsCapacity)
    issues.push({
      level: 'warning',
      message: 'Break-even ticket sales exceed the paid tickets available. At these prices and costs the event cannot break even, even if it sells out.',
    });
  if (!be.breakEvenTickets.ok) issues.push({ level: 'warning', message: be.breakEvenTickets.reason });

  const sensitivity = [-20, -10, 0, 10, 20].map((d) => ({
    label: d === 0 ? 'Expected' : `${d > 0 ? '+' : ''}${d} pts attendance`,
    profit: profitSnapshot(input, clamp(expectedPct + d, 0, 100)).profit,
  }));
  const priceSensitivity = [-0.2, -0.1, 0, 0.1, 0.2].map((f) => {
    const price = n(input.ticketPrice) * (1 + f);
    return { price, profit: profitSnapshot(input, expectedPct, price).profit };
  });

  return {
    issues,
    sellableCapacity: sellable,
    expected: profitSnapshot(input, expectedPct),
    conservative: profitSnapshot(input, consPct),
    optimistic: profitSnapshot(input, optPct),
    fullCapacity: profitSnapshot(input, 100),
    breakEven: be,
    sensitivity,
    priceSensitivity,
  };
}

// ----------------------------------------------------------- ticket pricing

export interface TicketPricingInput {
  fixedCosts: number;
  variableCostPerAttendee: number;
  expectedPaidTickets: number;
  targetProfit: number;
  targetMarginPercent: number;
  feePercent: number; // % of the gross (customer-paid) price
  feeFixed: number; // per ticket
  vatPercent: number; // 0 if not VAT registered / not applicable
  otherRevenue: number;
}

export interface TicketPricingResult {
  issues: Issue[];
  breakEvenPrice: Maybe<{ net: number; gross: number }>;
  targetProfitPrice: Maybe<{ net: number; gross: number }>;
  targetMarginPrice: Maybe<{ net: number; gross: number }>;
  ladder: { gross: number; net: number; profit: number; margin: number | null }[];
}

/**
 * Net revenue per ticket to the organiser (ex VAT, after fees) for a gross
 * customer price g: g/(1+v) − g·f − ff.
 */
export function netPerTicket(gross: number, feePercent: number, feeFixed: number, vatPercent: number): number {
  return gross / (1 + vatPercent / 100) - gross * (feePercent / 100) - feeFixed;
}

export function calculateTicketPricing(i: TicketPricingInput): TicketPricingResult {
  const issues: Issue[] = [];
  const q = n(i.expectedPaidTickets);
  if (!(q > 0)) issues.push({ field: 'expectedPaidTickets', level: 'error', message: 'Enter the number of paid tickets you expect to sell.' });
  requireNonNegative(issues, 'fixedCosts', 'Fixed costs', i.fixedCosts);
  requireNonNegative(issues, 'variableCostPerAttendee', 'Variable cost', i.variableCostPerAttendee);
  requireNonNegative(issues, 'vatPercent', 'VAT rate', i.vatPercent);
  if (n(i.targetMarginPercent) >= 100)
    issues.push({ field: 'targetMarginPercent', level: 'error', message: 'Target margin must be below 100%.' });
  const empty = { ok: false as const, reason: 'Fix the highlighted inputs.' };
  if (hasErrors(issues)) return { issues, breakEvenPrice: empty, targetProfitPrice: empty, targetMarginPrice: empty, ladder: [] };

  const v = n(i.vatPercent) / 100;
  const f = n(i.feePercent) / 100;
  const ff = n(i.feeFixed);
  const perTicketNeed = (extra: number) => (n(i.fixedCosts) + extra - n(i.otherRevenue)) / q + n(i.variableCostPerAttendee) + ff;
  const denom = 1 / (1 + v) - f;

  const solve = (need: number, d: number): Maybe<{ net: number; gross: number }> => {
    if (d <= 0)
      return { ok: false, reason: 'Fees and margin take up the whole ticket price, so no price can achieve this target.' };
    const gross = Math.max(0, need / d);
    return { ok: true, value: { gross, net: gross / (1 + v) } };
  };

  const m = n(i.targetMarginPercent) / 100;
  const ladderBase = solve(perTicketNeed(0), denom);
  const base = ladderBase.ok ? Math.max(1, ladderBase.value.gross) : 10;
  const ladder = [0.75, 1, 1.25, 1.5, 1.75, 2].map((k) => {
    const gross = Math.round(base * k * 100) / 100;
    const revenueExVat = (gross / (1 + v)) * q + n(i.otherRevenue);
    const profit = netPerTicket(gross, n(i.feePercent), ff, n(i.vatPercent)) * q + n(i.otherRevenue) - n(i.fixedCosts) - n(i.variableCostPerAttendee) * q;
    return { gross, net: gross / (1 + v), profit, margin: revenueExVat > 0 ? (profit / revenueExVat) * 100 : null };
  });

  return {
    issues,
    breakEvenPrice: ladderBase,
    targetProfitPrice: solve(perTicketNeed(n(i.targetProfit)), denom),
    // Margin target: profit = m × ticket revenue (ex VAT); other revenue offsets costs.
    targetMarginPrice: solve(perTicketNeed(0), (1 - m) / (1 + v) - f),
    ladder,
  };
}

// --------------------------------------------------------------------- ROI

export interface RoiInput {
  totalInvestment: number;
  directRevenue: number;
  /** Optional attributable value, e.g. leads × value per lead. */
  leads: number;
  valuePerLead: number;
  otherValue: number;
  attendees: number;
}

export interface RoiResult {
  issues: Issue[];
  totalReturn: number;
  netReturn: number;
  roiPercent: number | null;
  returnPerPound: number | null;
  costPerAttendee: number | null;
  costPerLead: number | null;
  directOnlyRoi: number | null;
}

export function calculateRoi(i: RoiInput): RoiResult {
  const issues: Issue[] = [];
  for (const [k, v] of Object.entries(i)) requireNonNegative(issues, k, 'Values', v as number);
  if (!(n(i.totalInvestment) > 0))
    issues.push({ field: 'totalInvestment', level: 'error', message: 'Enter the total cost of the event to calculate ROI.' });
  const leadValue = n(i.leads) * n(i.valuePerLead);
  const totalReturn = n(i.directRevenue) + leadValue + n(i.otherValue);
  const net = totalReturn - n(i.totalInvestment);
  const roi = safeDiv(net, n(i.totalInvestment));
  return {
    issues,
    totalReturn,
    netReturn: net,
    roiPercent: roi === null ? null : roi * 100,
    returnPerPound: safeDiv(totalReturn, n(i.totalInvestment)),
    costPerAttendee: safeDiv(n(i.totalInvestment), n(i.attendees)),
    costPerLead: safeDiv(n(i.totalInvestment), n(i.leads)),
    directOnlyRoi: (() => {
      const r = safeDiv(n(i.directRevenue) - n(i.totalInvestment), n(i.totalInvestment));
      return r === null ? null : r * 100;
    })(),
  };
}

// ------------------------------------------------------------ booking fees

export interface BookingFeeInput {
  ticketPrice: number;
  quantity: number;
  platformPercent: number;
  platformFixed: number;
  paymentPercent: number;
  paymentFixed: number;
  /** VAT charged on the fees themselves (some platforms add this). */
  vatOnFeesPercent: number;
  mode: 'absorb' | 'pass';
}

export interface BookingFeeResult {
  issues: Issue[];
  buyerPays: number;
  feesPerTicket: number;
  organiserReceives: number;
  totalBuyerPays: number;
  totalFees: number;
  totalOrganiserReceives: number;
  effectiveFeePercent: number | null;
}

export function feesOn(amount: number, i: BookingFeeInput): number {
  const vat = 1 + n(i.vatOnFeesPercent) / 100;
  const pctTotal = (n(i.platformPercent) + n(i.paymentPercent)) / 100;
  return (amount * pctTotal + n(i.platformFixed) + n(i.paymentFixed)) * vat;
}

export function calculateBookingFees(i: BookingFeeInput): BookingFeeResult {
  const issues: Issue[] = [];
  for (const k of ['ticketPrice', 'quantity', 'platformPercent', 'platformFixed', 'paymentPercent', 'paymentFixed', 'vatOnFeesPercent'] as const)
    requireNonNegative(issues, k, 'Values', i[k]);
  const price = n(i.ticketPrice);
  const qty = Math.floor(n(i.quantity));
  let buyerPays = price;
  if (i.mode === 'pass') {
    const vat = 1 + n(i.vatOnFeesPercent) / 100;
    const pctTotal = ((n(i.platformPercent) + n(i.paymentPercent)) / 100) * vat;
    const fixed = (n(i.platformFixed) + n(i.paymentFixed)) * vat;
    if (pctTotal >= 1) {
      issues.push({ level: 'error', message: 'Percentage fees of 100% or more cannot be passed on.' });
    } else {
      buyerPays = (price + fixed) / (1 - pctTotal);
    }
  }
  const fees = feesOn(buyerPays, i);
  const organiser = buyerPays - fees;
  if (organiser < 0) issues.push({ level: 'warning', message: 'Fees are larger than the ticket price, so you would lose money on each ticket.' });
  return {
    issues,
    buyerPays,
    feesPerTicket: fees,
    organiserReceives: organiser,
    totalBuyerPays: buyerPays * qty,
    totalFees: fees * qty,
    totalOrganiserReceives: organiser * qty,
    effectiveFeePercent: pct(fees, buyerPays),
  };
}
