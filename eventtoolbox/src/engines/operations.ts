/** Catering, staffing and attendance engines. */
import { Issue, n, pct, requireNonNegative, safeDiv, sum } from './common';

// ----------------------------------------------------------------- catering

export interface CateringInput {
  guests: number;
  foodPerHead: number;
  drinksPerHead: number;
  /** % extra food ordered to cover second helpings/dietary swaps. */
  overagePercent: number;
  staffCount: number;
  staffHours: number;
  staffRate: number;
  equipmentHire: number;
  deliveryAndSetup: number;
  serviceChargePercent: number;
  vatPercent: number;
  /** Whether per-head prices already include VAT. */
  pricesIncludeVat: boolean;
}

export interface CateringResult {
  issues: Issue[];
  food: number;
  drinks: number;
  staff: number;
  equipment: number;
  delivery: number;
  subtotal: number;
  serviceCharge: number;
  vat: number;
  total: number;
  perHead: number | null;
}

export function calculateCatering(i: CateringInput): CateringResult {
  const issues: Issue[] = [];
  for (const k of Object.keys(i) as (keyof CateringInput)[])
    if (typeof i[k] === 'number') requireNonNegative(issues, k, 'Values', i[k] as number);
  const guests = Math.floor(n(i.guests));
  if (!(guests > 0)) issues.push({ field: 'guests', level: 'error', message: 'Enter the number of guests being catered for.' });
  const food = guests * n(i.foodPerHead) * (1 + n(i.overagePercent) / 100);
  const drinks = guests * n(i.drinksPerHead);
  const staff = n(i.staffCount) * n(i.staffHours) * n(i.staffRate);
  const equipment = n(i.equipmentHire);
  const delivery = n(i.deliveryAndSetup);
  const subtotal = food + drinks + staff + equipment + delivery;
  const serviceCharge = (food + drinks) * (n(i.serviceChargePercent) / 100);
  const vat = i.pricesIncludeVat ? 0 : (subtotal + serviceCharge) * (n(i.vatPercent) / 100);
  const total = subtotal + serviceCharge + vat;
  return { issues, food, drinks, staff, equipment, delivery, subtotal, serviceCharge, vat, total, perHead: safeDiv(total, guests) };
}

// ----------------------------------------------------------------- staffing

export interface StaffRole {
  id: string;
  role: string;
  count: number;
  hours: number; // per person, for the whole event
  rate: number; // per hour
  expensesPerPerson: number;
}

export interface StaffingInput {
  roles: StaffRole[];
  onCostPercent: number; // employer costs, holiday pay etc.
  overtimeThresholdHours: number; // per person; 0 = no overtime
  overtimeMultiplier: number;
  contingencyPercent: number;
  attendees: number;
}

export interface StaffingRoleResult {
  id: string;
  role: string;
  people: number;
  totalHours: number;
  basePay: number;
  overtimePay: number;
  onCosts: number;
  expenses: number;
  total: number;
}

export interface StaffingResult {
  issues: Issue[];
  roles: StaffingRoleResult[];
  totalPeople: number;
  totalHours: number;
  pay: number;
  onCosts: number;
  expenses: number;
  contingency: number;
  total: number;
  perAttendee: number | null;
  perHour: number | null;
}

export function calculateStaffing(i: StaffingInput): StaffingResult {
  const issues: Issue[] = [];
  requireNonNegative(issues, 'onCostPercent', 'On-costs', i.onCostPercent);
  requireNonNegative(issues, 'contingencyPercent', 'Contingency', i.contingencyPercent);
  const threshold = n(i.overtimeThresholdHours);
  const mult = n(i.overtimeMultiplier, 1) || 1;
  if (threshold > 0 && mult < 1) issues.push({ level: 'warning', message: 'An overtime multiplier below 1 reduces pay for overtime hours.' });
  const roles = i.roles.map((r) => {
    if (n(r.count) < 0 || n(r.hours) < 0 || n(r.rate) < 0 || n(r.expensesPerPerson) < 0)
      issues.push({ level: 'error', message: `"${r.role || 'Unnamed role'}" has a negative value.` });
    const people = Math.max(0, n(r.count));
    const hours = Math.max(0, n(r.hours));
    const regular = threshold > 0 ? Math.min(hours, threshold) : hours;
    const ot = threshold > 0 ? Math.max(0, hours - threshold) : 0;
    const basePay = people * regular * n(r.rate);
    const overtimePay = people * ot * n(r.rate) * mult;
    const onCosts = (basePay + overtimePay) * (n(i.onCostPercent) / 100);
    const expenses = people * n(r.expensesPerPerson);
    return {
      id: r.id,
      role: r.role || 'Unnamed role',
      people,
      totalHours: people * hours,
      basePay,
      overtimePay,
      onCosts,
      expenses,
      total: basePay + overtimePay + onCosts + expenses,
    };
  });
  const pay = sum(roles.map((r) => r.basePay + r.overtimePay));
  const onCosts = sum(roles.map((r) => r.onCosts));
  const expenses = sum(roles.map((r) => r.expenses));
  const contingency = (pay + onCosts + expenses) * (n(i.contingencyPercent) / 100);
  const total = pay + onCosts + expenses + contingency;
  const totalHours = sum(roles.map((r) => r.totalHours));
  return {
    issues,
    roles,
    totalPeople: sum(roles.map((r) => r.people)),
    totalHours,
    pay,
    onCosts,
    expenses,
    contingency,
    total,
    perAttendee: safeDiv(total, n(i.attendees)),
    perHour: safeDiv(total, totalHours),
  };
}

// --------------------------------------------------------------- attendance

export interface AttendanceInput {
  paidTickets: number;
  paidShowRate: number; // %
  freeRegistrations: number;
  freeShowRate: number; // %
  complimentary: number;
  compShowRate: number; // %
  expectedWalkIns: number;
  capacity: number;
  /** Optional funnel to estimate registrations still to come. */
  audienceReach: number;
  conversionPercent: number;
  /** Fraction of the funnel still expected before the event (0-100). */
  remainingSalesPercent: number;
}

export interface AttendanceResult {
  issues: Issue[];
  fromPaid: number;
  fromFree: number;
  fromComp: number;
  walkIns: number;
  futureRegistrations: number;
  futureAttendees: number;
  expected: number;
  low: number;
  high: number;
  capacityUsePercent: number | null;
  overCapacity: boolean;
  noShows: number;
}

export function calculateAttendance(i: AttendanceInput): AttendanceResult {
  const issues: Issue[] = [];
  for (const k of Object.keys(i) as (keyof AttendanceInput)[]) requireNonNegative(issues, k, 'Values', i[k]);
  for (const k of ['paidShowRate', 'freeShowRate', 'compShowRate', 'conversionPercent', 'remainingSalesPercent'] as const)
    if (n(i[k]) > 100) issues.push({ field: k, level: 'error', message: 'Percentages cannot exceed 100%.' });
  const fromPaid = n(i.paidTickets) * (n(i.paidShowRate) / 100);
  const fromFree = n(i.freeRegistrations) * (n(i.freeShowRate) / 100);
  const fromComp = n(i.complimentary) * (n(i.compShowRate) / 100);
  const futureRegistrations = n(i.audienceReach) * (n(i.conversionPercent) / 100) * (n(i.remainingSalesPercent) / 100);
  // Future registrations are assumed to show at the paid rate when there are paid tickets, otherwise the free rate.
  const futureRate = n(i.paidTickets) > 0 ? n(i.paidShowRate) : n(i.freeShowRate);
  const futureAttendees = futureRegistrations * (futureRate / 100);
  const walkIns = n(i.expectedWalkIns);
  const expectedRaw = fromPaid + fromFree + fromComp + futureAttendees + walkIns;
  const expected = Math.round(expectedRaw);
  // Range: ±10% on show rates and ±50% on walk-ins/future registrations.
  const low = Math.round((fromPaid + fromFree + fromComp) * 0.9 + (futureAttendees + walkIns) * 0.5);
  const high = Math.round(
    Math.min(n(i.paidTickets), fromPaid * 1.1) +
      Math.min(n(i.freeRegistrations), fromFree * 1.1) +
      Math.min(n(i.complimentary), fromComp * 1.1) +
      (futureAttendees + walkIns) * 1.5,
  );
  const registered = n(i.paidTickets) + n(i.freeRegistrations) + n(i.complimentary) + futureRegistrations;
  const cap = n(i.capacity);
  const overCapacity = cap > 0 && high > cap;
  if (overCapacity)
    issues.push({ level: 'warning', message: 'The high estimate exceeds your capacity. Plan how you will manage arrivals if more people attend than expected.' });
  return {
    issues,
    fromPaid,
    fromFree,
    fromComp,
    walkIns,
    futureRegistrations,
    futureAttendees,
    expected,
    low,
    high,
    capacityUsePercent: cap > 0 ? pct(expected, cap) : null,
    overCapacity,
    noShows: Math.max(0, Math.round(registered - (expectedRaw - walkIns))),
  };
}
