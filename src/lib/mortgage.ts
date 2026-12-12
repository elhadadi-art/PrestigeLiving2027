/** Mortgage simulation (constant monthly payments). Indicative only. */

export interface LoanInput {
  /** Property price (MAD). */
  price: number;
  /** Down payment (MAD). */
  downPayment: number;
  /** Nominal annual interest rate, in percent (e.g. 5 for 5 %). */
  annualRate: number;
  years: number;
}

export interface LoanResult {
  principal: number;
  monthly: number;
  totalPaid: number;
  totalInterest: number;
  /** Net monthly income needed to stay under the debt ratio. */
  minIncome: number;
}

/** Banks in Morocco usually cap monthly repayments at 45 % of net income. */
export const MAX_DEBT_RATIO = 0.45;

export const DEFAULTS = {
  downPaymentPct: 20,
  annualRate: 5,
  years: 20,
  minYears: 5,
  maxYears: 30,
  minRate: 1,
  maxRate: 10,
} as const;

/** Classic annuity formula. Returns 0 for an empty loan. */
export function monthlyPayment(principal: number, annualRate: number, years: number): number {
  const n = Math.round(years * 12);
  if (principal <= 0 || n <= 0) return 0;
  const r = annualRate / 100 / 12;
  if (r === 0) return principal / n;
  return (principal * r) / (1 - Math.pow(1 + r, -n));
}

const clamp = (v: number, min: number, max: number) =>
  Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : min;

export function simulateLoan(input: LoanInput): LoanResult {
  const price = clamp(input.price, 0, 1e12);
  const downPayment = clamp(input.downPayment, 0, price);
  const annualRate = clamp(input.annualRate, 0, 30);
  const years = clamp(input.years, 1, 40);
  const principal = price - downPayment;
  const monthly = monthlyPayment(principal, annualRate, years);
  const totalPaid = monthly * Math.round(years * 12);
  return {
    principal,
    monthly,
    totalPaid,
    totalInterest: Math.max(0, totalPaid - principal),
    minIncome: monthly / MAX_DEBT_RATIO,
  };
}
