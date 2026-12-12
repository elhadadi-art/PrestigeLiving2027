import { describe, expect, it } from "vitest";
import { monthlyPayment, simulateLoan } from "@/lib/mortgage";

describe("monthlyPayment", () => {
  it("matches the standard annuity formula", () => {
    // 1 000 000 MAD over 20 years at 5 %: 6 599.56 MAD per month
    expect(monthlyPayment(1_000_000, 5, 20)).toBeCloseTo(6599.56, 1);
    // 3 600 000 MAD over 25 years at 4.5 %: 20 009.97 MAD per month
    expect(monthlyPayment(3_600_000, 4.5, 25)).toBeCloseTo(20009.97, 1);
  });

  it("handles a 0 % rate and an empty loan", () => {
    expect(monthlyPayment(240_000, 0, 20)).toBe(1000);
    expect(monthlyPayment(0, 5, 20)).toBe(0);
  });
});

describe("simulateLoan", () => {
  it("computes the borrowed amount, interest and income", () => {
    const r = simulateLoan({ price: 4_500_000, downPayment: 900_000, annualRate: 5, years: 20 });
    expect(r.principal).toBe(3_600_000);
    expect(r.monthly).toBeCloseTo(23758.41, 1);
    expect(r.totalPaid).toBeCloseTo(r.monthly * 240, 6);
    expect(r.totalInterest).toBeCloseTo(r.totalPaid - 3_600_000, 6);
    expect(r.minIncome).toBeCloseTo(r.monthly / 0.45, 6);
  });

  it("never lets the down payment exceed the price", () => {
    const r = simulateLoan({ price: 1_000_000, downPayment: 2_000_000, annualRate: 5, years: 20 });
    expect(r.principal).toBe(0);
    expect(r.monthly).toBe(0);
  });

  it("survives invalid input", () => {
    const r = simulateLoan({
      price: Number.NaN,
      downPayment: -5,
      annualRate: Number.NaN,
      years: 0,
    });
    expect(Number.isFinite(r.monthly)).toBe(true);
    expect(r.principal).toBe(0);
  });
});
