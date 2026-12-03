import type { EMI } from "./types";

/**
 * EMI finance helpers.
 *
 * Two ways to define a loan:
 *  - Principal + annual interest % + tenure (months) → we compute the monthly EMI.
 *  - Principal + monthly EMI + tenure → we derive the implied interest %.
 *
 * Auto-calculation rules (the "smart" part):
 *  - If the user enters principal, interest %, and number of EMIs (tenure),
 *    we compute the monthly EMI via the standard amortization formula.
 *  - If the user enters principal, monthly EMI, and number of EMIs, we solve
 *    for the implied annual interest rate (bisection on the amortization formula).
 *  - The end date is always derived from start date + number of EMIs.
 *  - Interest paid = total payable − principal.
 */

export interface EMIInput {
  principal: number; // total loan amount
  monthlyAmount?: number; // monthly EMI (optional — may be auto-computed)
  interestRate: number; // annual interest % (may be 0)
  numberOfEMIs: number; // tenure in months
  startDate: string; // YYYY-MM-DD
}

export interface EMIComputed {
  monthlyAmount: number;
  interestRate: number; // annual %
  numberOfEMIs: number;
  totalPayable: number;
  totalInterest: number;
  endDate: string; // YYYY-MM-DD
}

/** Standard reducing-balance monthly EMI formula. */
export function computeMonthlyEMI(
  principal: number,
  annualRatePct: number,
  tenureMonths: number,
): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  if (annualRatePct <= 0) return principal / tenureMonths;
  const r = annualRatePct / 100 / 12;
  const emi = (principal * r * Math.pow(1 + r, tenureMonths)) / (Math.pow(1 + r, tenureMonths) - 1);
  return Math.round(emi * 100) / 100;
}

/**
 * Solve for the annual interest rate given principal, monthly EMI and tenure.
 * Uses bisection on the amortization equation. Returns annual %.
 */
export function solveInterestRate(
  principal: number,
  monthlyAmount: number,
  tenureMonths: number,
): number {
  if (principal <= 0 || tenureMonths <= 0 || monthlyAmount <= 0) return 0;
  const flat = (monthlyAmount * tenureMonths) / principal;
  if (flat <= 1) return 0; // no interest / loss-making
  // If EMI == principal/tenure exactly, rate is 0.
  if (Math.abs(monthlyAmount - principal / tenureMonths) < 1e-6) return 0;

  // Bisection between 0% and 1000% annual (extremely wide bracket).
  let lo = 0;
  let hi = 1000;
  const target = monthlyAmount;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const computed = computeMonthlyEMI(principal, mid, tenureMonths);
    if (computed < target) lo = mid;
    else hi = mid;
  }
  return Math.round(((lo + hi) / 2) * 100) / 100;
}

/** Add N months to a YYYY-MM-DD date, returning YYYY-MM-DD. */
export function addMonths(dateStr: string, months: number): string {
  const d = new Date(dateStr + "T00:00:00");
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split("T")[0] ?? dateStr;
}

/** Number of months between two YYYY-MM-DD dates (tenure — inverse of addMonths). */
export function monthsBetween(start: string, end: string): number {
  const s = new Date(start + "T00:00:00");
  const e = new Date(end + "T00:00:00");
  return (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth());
}

/**
 * Whole months elapsed since start, relative to a reference date.
 * Considers all past installment dates as paid: if the installment due-day
 * has already passed in the current month, that month is counted too.
 */
export function monthsElapsed(start: string, ref: Date): number {
  const s = new Date(start + "T00:00:00");
  const monthDiff = (ref.getFullYear() - s.getFullYear()) * 12 + (ref.getMonth() - s.getMonth());
  // If the installment due-day has already passed in the current month, count it as paid
  if (ref.getDate() >= s.getDate()) {
    return Math.max(0, monthDiff + 1);
  }
  return Math.max(0, monthDiff);
}

/**
 * Effective number of installments paid for an EMI at `ref`.
 * If `paidCount` (manual override) is set, use max(manual, auto-elapsed)
 * — so the user can mark more as paid than the calendar suggests, and it
 * still auto-increments month-over-month.
 */
export function effectivePaidCount(emi: EMI, ref: Date = new Date()): number {
  const auto = monthsElapsed(emi.startDate, ref);
  const total = monthsBetween(emi.startDate, emi.endDate);
  const manual = typeof emi.paidCount === "number" && !isNaN(emi.paidCount) ? emi.paidCount : 0;
  return Math.min(total, Math.max(auto, manual));
}

/**
 * Compute everything from a set of inputs, applying auto-calc rules:
 *  - If monthlyAmount is missing/0 → derive from principal + rate + tenure.
 *  - If interestRate is 0 but monthlyAmount is set and implies interest → derive rate.
 *  - endDate always derived from startDate + numberOfEMIs.
 */
export function computeEMI(input: EMIInput): EMIComputed {
  const principal = Math.max(0, input.principal || 0);
  const tenure = Math.max(0, Math.round(input.numberOfEMIs || 0));

  let monthly = input.monthlyAmount ?? 0;
  let rate = input.interestRate ?? 0;

  if (monthly > 0 && rate === 0 && principal > 0 && tenure > 0) {
    // User gave EMI + tenure but no rate → derive implied rate.
    rate = solveInterestRate(principal, monthly, tenure);
  } else if ((monthly <= 0 || monthly === undefined) && principal > 0 && tenure > 0) {
    // User gave principal + rate + tenure → compute EMI.
    monthly = computeMonthlyEMI(principal, rate, tenure);
  } else if (monthly <= 0 && tenure > 0) {
    monthly = principal / tenure;
  }

  const totalPayable = monthly * tenure;
  const totalInterest = Math.max(0, totalPayable - principal);
  const endDate = addMonths(input.startDate, tenure);

  return {
    monthlyAmount: Math.round(monthly * 100) / 100,
    interestRate: rate,
    numberOfEMIs: tenure,
    totalPayable: Math.round(totalPayable * 100) / 100,
    totalInterest: Math.round(totalInterest * 100) / 100,
    endDate,
  };
}

export interface EMILifetimeStats {
  totalMonths: number;
  elapsedMonths: number;
  remainingMonths: number;
  paidAmount: number; // principal+interest paid so far
  remainingAmount: number; // future obligations
  interestPaid: number; // interest portion of paid amount
  principalPaid: number; // principal portion of paid amount
  remainingInterest: number; // interest still to be paid
  remainingPrincipal: number; // principal still to be paid
  progressPct: number; // 0-100
  isActive: boolean; // within start→end window today
  endDate: string;
  totalInterest: number;
  totalPayable: number;
}

/**
 * Per-EMI amortization-aware stats.
 * Uses reducing-balance interest: each month interest = outstanding principal × monthly rate.
 */
export function computeEMIStats(emi: EMI, ref: Date = new Date()): EMILifetimeStats {
  const totalMonths = monthsBetween(emi.startDate, emi.endDate);
  const elapsed = Math.min(effectivePaidCount(emi, ref), totalMonths);
  const remainingMonths = Math.max(0, totalMonths - elapsed);

  const monthly = emi.monthlyAmount;
  const principal = emi.totalAmount;
  const monthlyRate = emi.interestRate / 100 / 12;

  let outstanding = principal;
  let interestPaid = 0;
  let principalPaid = 0;

  for (let i = 0; i < elapsed; i++) {
    const interest = outstanding * monthlyRate;
    const principalPart = Math.max(0, monthly - interest);
    interestPaid += interest;
    principalPaid += principalPart;
    outstanding = Math.max(0, outstanding - principalPart);
  }

  const paidAmount = elapsed * monthly;
  const totalPayable = totalMonths * monthly;
  const totalInterest = Math.max(0, totalPayable - principal);
  const remainingAmount = Math.max(0, totalPayable - paidAmount);
  const remainingInterest = Math.max(0, totalInterest - interestPaid);
  const remainingPrincipal = Math.max(0, principal - principalPaid);
  const progressPct = totalPayable > 0 ? (paidAmount / totalPayable) * 100 : 0;

  const start = new Date(emi.startDate + "T00:00:00");
  const end = new Date(emi.endDate + "T00:00:00");
  const isActive = ref >= start && ref <= end;

  return {
    totalMonths,
    elapsedMonths: elapsed,
    remainingMonths,
    paidAmount: Math.round(paidAmount * 100) / 100,
    remainingAmount: Math.round(remainingAmount * 100) / 100,
    interestPaid: Math.round(interestPaid * 100) / 100,
    principalPaid: Math.round(principalPaid * 100) / 100,
    remainingInterest: Math.round(remainingInterest * 100) / 100,
    remainingPrincipal: Math.round(remainingPrincipal * 100) / 100,
    progressPct,
    isActive,
    endDate: emi.endDate,
    totalInterest: Math.round(totalInterest * 100) / 100,
    totalPayable: Math.round(totalPayable * 100) / 100,
  };
}

export interface EMIPortfolioStats {
  monthlyEMITotal: number; // active EMIs this month
  activeCount: number;
  totalPayable: number; // across all EMIs
  totalInterest: number; // across all EMIs
  totalPaid: number;
  totalRemaining: number;
  interestPaid: number;
  principalPaid: number;
  remainingInterest: number;
  remainingPrincipal: number;
  avgInterestRate: number; // weighted by principal
  totalPrincipal: number;
}

export function computeEMIPortfolio(emis: EMI[], ref: Date = new Date()): EMIPortfolioStats {
  let monthlyEMITotal = 0;
  let activeCount = 0;
  let totalPayable = 0;
  let totalInterest = 0;
  let totalPaid = 0;
  let totalRemaining = 0;
  let interestPaid = 0;
  let principalPaid = 0;
  let remainingInterest = 0;
  let remainingPrincipal = 0;
  let totalPrincipal = 0;

  emis.forEach((e) => {
    const s = computeEMIStats(e, ref);
    if (s.isActive) {
      monthlyEMITotal += e.monthlyAmount;
      activeCount++;
    }
    totalPayable += s.totalPayable;
    totalInterest += s.totalInterest;
    totalPaid += s.paidAmount;
    totalRemaining += s.remainingAmount;
    interestPaid += s.interestPaid;
    principalPaid += s.principalPaid;
    remainingInterest += s.remainingInterest;
    remainingPrincipal += s.remainingPrincipal;
    totalPrincipal += e.totalAmount;
  });

  const avgInterestRate =
    totalPrincipal > 0
      ? emis.reduce((sum, e) => sum + e.interestRate * e.totalAmount, 0) / totalPrincipal
      : 0;

  return {
    monthlyEMITotal,
    activeCount,
    totalPayable: Math.round(totalPayable * 100) / 100,
    totalInterest: Math.round(totalInterest * 100) / 100,
    totalPaid: Math.round(totalPaid * 100) / 100,
    totalRemaining: Math.round(totalRemaining * 100) / 100,
    interestPaid: Math.round(interestPaid * 100) / 100,
    principalPaid: Math.round(principalPaid * 100) / 100,
    remainingInterest: Math.round(remainingInterest * 100) / 100,
    remainingPrincipal: Math.round(remainingPrincipal * 100) / 100,
    avgInterestRate: Math.round(avgInterestRate * 100) / 100,
    totalPrincipal: Math.round(totalPrincipal * 100) / 100,
  };
}

/** Months since epoch (0 = Jan 1970) for a YYYY-MM-DD date — stable month arithmetic. */
function monthIndex(dateStr: string): number {
  const d = new Date(dateStr + "T00:00:00");
  return d.getFullYear() * 12 + d.getMonth();
}

export interface YearlyPaidStat {
  year: number;
  paid: number;
  interest: number;
  principal: number;
  installments: number;
}

interface ScheduleInstallment {
  monthIdx: number;
  interest: number;
  principal: number;
  paid: boolean;
}

/** Build the full amortization schedule for one EMI, marking paid installments
 *  (every installment whose due date has already passed, per "past dates are paid"). */
function buildSchedule(emi: EMI, ref: Date): ScheduleInstallment[] {
  const totalMonths = monthsBetween(emi.startDate, emi.endDate);
  const startIdx = monthIndex(emi.startDate);
  const startDay = new Date(emi.startDate + "T00:00:00").getDate();
  const refIdx = ref.getFullYear() * 12 + ref.getMonth();
  const monthlyRate = emi.interestRate / 100 / 12;
  // Manual override: mark the first `paidCount` installments as paid regardless
  // of the calendar, while still auto-incrementing with elapsed months.
  const manualPaid = typeof emi.paidCount === "number" && !isNaN(emi.paidCount) ? emi.paidCount : 0;
  const paidThreshold = Math.max(0, Math.min(totalMonths, manualPaid));
  let outstanding = emi.totalAmount;
  const schedule: ScheduleInstallment[] = [];
  for (let i = 0; i < totalMonths; i++) {
    const monthIdx = startIdx + i;
    const interest = outstanding * monthlyRate;
    const principal = Math.max(0, emi.monthlyAmount - interest);
    outstanding = Math.max(0, outstanding - principal);
    let paid = false;
    if (i < paidThreshold) paid = true;
    else if (monthIdx < refIdx) paid = true;
    else if (monthIdx === refIdx && ref.getDate() >= startDay) paid = true;
    schedule.push({ monthIdx, interest, principal, paid });
  }
  return schedule;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** EMI paid grouped by calendar year (this year vs last year + full history). */
export function computeYearlyStats(
  emis: EMI[],
  ref: Date = new Date(),
): { thisYear: YearlyPaidStat; lastYear: YearlyPaidStat; byYear: YearlyPaidStat[] } {
  const yearMap = new Map<number, YearlyPaidStat>();
  emis.forEach((emi) => {
    buildSchedule(emi, ref).forEach((inst) => {
      if (!inst.paid) return;
      const year = Math.floor(inst.monthIdx / 12);
      const existing = yearMap.get(year) ?? {
        year,
        paid: 0,
        interest: 0,
        principal: 0,
        installments: 0,
      };
      existing.paid += emi.monthlyAmount;
      existing.interest += inst.interest;
      existing.principal += inst.principal;
      existing.installments += 1;
      yearMap.set(year, existing);
    });
  });
  const byYear = Array.from(yearMap.values())
    .sort((a, b) => a.year - b.year)
    .map((s) => ({
      ...s,
      paid: round2(s.paid),
      interest: round2(s.interest),
      principal: round2(s.principal),
    }));
  const curYear = ref.getFullYear();
  const thisYear = byYear.find((y) => y.year === curYear) ?? {
    year: curYear,
    paid: 0,
    interest: 0,
    principal: 0,
    installments: 0,
  };
  const lastYear = byYear.find((y) => y.year === curYear - 1) ?? {
    year: curYear - 1,
    paid: 0,
    interest: 0,
    principal: 0,
    installments: 0,
  };
  return { thisYear, lastYear, byYear };
}

export interface MonthlyPaidPoint {
  key: string;
  label: string;
  paid: number;
  cumulative: number;
}

/** Monthly EMI paid (bars) + running cumulative total (line) for the last N months. */
export function computePaidSeries(
  emis: EMI[],
  ref: Date = new Date(),
  months = 12,
): MonthlyPaidPoint[] {
  const refIdx = ref.getFullYear() * 12 + ref.getMonth();
  const monthMap = new Map<number, number>();
  let minIdx = Infinity;
  emis.forEach((emi) => {
    buildSchedule(emi, ref).forEach((inst) => {
      if (!inst.paid) return;
      monthMap.set(inst.monthIdx, (monthMap.get(inst.monthIdx) ?? 0) + emi.monthlyAmount);
      minIdx = Math.min(minIdx, inst.monthIdx);
    });
  });
  if (minIdx === Infinity) minIdx = refIdx;
  const all: MonthlyPaidPoint[] = [];
  let cumulative = 0;
  for (let i = minIdx; i <= refIdx; i++) {
    const paid = monthMap.get(i) ?? 0;
    cumulative += paid;
    const d = new Date(Math.floor(i / 12), i % 12, 1);
    all.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
      paid: round2(paid),
      cumulative: round2(cumulative),
    });
  }
  return all.slice(-months);
}

export interface ProjectionMonth {
  key: string;
  label: string;
  emi: number; // total EMI due that month (active EMIs)
  income: number; // total income received that month (passed in)
  remaining: number; // income - emi
  cumulativeRemaining: number; // running total of remaining
}

/**
 * EMI outflow vs income for the last N months ending at `ref` (inclusive of
 * ref's month). Shows actual history — past months only. Income per month is
 * supplied via `incomeFor(key)` so the caller pulls from real income
 * transactions (and falls back to a goal/avg when none logged).
 */
export function computeProjection(
  emis: EMI[],
  ref: Date,
  months: number,
  incomeFor: (key: string) => number,
): ProjectionMonth[] {
  const out: ProjectionMonth[] = [];
  let cumulative = 0;
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(ref.getFullYear(), ref.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
    const emi = emis.reduce((sum, e) => {
      const start = new Date(e.startDate + "T00:00:00");
      const end = new Date(e.endDate + "T00:00:00");
      const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
      const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      // EMI is due this month if its active window overlaps the month
      if (monthEnd >= start && monthStart <= end) return sum + e.monthlyAmount;
      return sum;
    }, 0);
    const income = incomeFor(key) || 0;
    const remaining = income - emi;
    cumulative += remaining;
    out.push({ key, label, emi, income, remaining, cumulativeRemaining: round2(cumulative) });
  }
  return out;
}

/**
 * EMI outflow vs income for every month from `fromDate` through `ref` —
 * actual history over an explicit date range.
 */
export function computeProjectionRange(
  emis: EMI[],
  ref: Date,
  fromDate: Date,
  incomeFor: (key: string) => number,
): ProjectionMonth[] {
  const out: ProjectionMonth[] = [];
  const fromIdx = fromDate.getFullYear() * 12 + fromDate.getMonth();
  const refIdx = ref.getFullYear() * 12 + ref.getMonth();
  const months = Math.max(1, refIdx - fromIdx + 1);
  let cumulative = 0;
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(ref.getFullYear(), ref.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
    const emi = emis.reduce((sum, e) => {
      const start = new Date(e.startDate + "T00:00:00");
      const end = new Date(e.endDate + "T00:00:00");
      const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
      const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      if (monthEnd >= start && monthStart <= end) return sum + e.monthlyAmount;
      return sum;
    }, 0);
    const income = incomeFor(key) || 0;
    const remaining = income - emi;
    cumulative += remaining;
    out.push({ key, label, emi, income, remaining, cumulativeRemaining: round2(cumulative) });
  }
  return out;
}
