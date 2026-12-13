import { describe, expect, it } from "vitest";
import { affordability, debtPayoff, growthProjection, loanSummary, monthlyPayment, monthlyToReach, monthsToReach, received, runwayMonths, splitBill, byCategory } from "@/lib/finance";

describe("loans", () => {
  it("matches the standard amortisation formula", () => {
    // 10,000 at 12% over 12 months = 888.49 a month (textbook value)
    expect(monthlyPayment(10000, 12, 12)).toBeCloseTo(888.49, 2);
    expect(monthlyPayment(1200, 0, 12)).toBe(100);
  });
  it("totals interest and fees and pays the balance down to zero", () => {
    const s = loanSummary(15000, 7.9, 60, 950);
    expect(s.balances.at(-1)!).toBeLessThan(0.01);
    expect(s.totalCost).toBeCloseTo(s.monthly * 60 + 950, 6);
    expect(s.totalInterest).toBeGreaterThan(3000);
  });
});

describe("savings", () => {
  it("needs target/months without interest", () => {
    expect(monthlyToReach(6000, 1200, 12, 0)).toBe(400);
    expect(monthsToReach(6000, 1200, 400, 0)).toBe(12);
  });
  it("needs less each month with interest", () => {
    expect(monthlyToReach(6000, 1200, 12, 5)).toBeLessThan(400);
  });
  it("returns 0 and never-reached correctly", () => {
    expect(monthlyToReach(100, 200, 12)).toBe(0);
    expect(monthsToReach(1000, 0, 0)).toBe(Infinity);
  });
  it("projects growth with contributions and inflation", () => {
    const pts = growthProjection(0, 100, 0, 2, 10);
    expect(pts.at(-1)!.value).toBeCloseTo(2400);
    expect(pts.at(-1)!.realValue).toBeCloseTo(2400 / 1.21, 4);
  });
});

describe("affordability", () => {
  it("is comfortable with a 3-month buffer left", () => {
    expect(affordability(1000, 3000, 1000, 5000).tone).toBe("good");
  });
  it("warns when the buffer gets thin", () => {
    expect(affordability(1000, 3000, 1000, 2500).tone).toBe("warn");
  });
  it("says not yet and counts months to save", () => {
    const r = affordability(1_200_000, 450_000, 320_000, 600_000);
    expect(r.tone).toBe("bad");
    expect(r.monthsToSave).toBe(5);
  });
  it("judges instalments against the monthly surplus", () => {
    expect(affordability(1200, 3000, 2000, 0, 12).tone).toBe("good");
    expect(affordability(12000, 3000, 2000, 0, 12).tone).toBe("warn");
    expect(affordability(24000, 3000, 2000, 0, 12).tone).toBe("bad");
  });
});

describe("bill split", () => {
  it("splits shared and personal items and adds service in proportion", () => {
    const r = splitBill(
      [
        { label: "Jollof", amount: 9000, sharedBy: [] },
        { label: "Chapman", amount: 2500, sharedBy: ["Tobi"] },
        { label: "Wine", amount: 12000, sharedBy: ["Ada", "Kemi"] },
      ],
      ["Ada", "Kemi", "Tobi"],
      10,
    );
    expect(r.subtotal).toBe(23500);
    expect(r.total).toBeCloseTo(25850);
    expect(r.perPerson.Tobi).toBeCloseTo((3000 + 2500) * 1.1);
    expect(r.perPerson.Ada).toBeCloseTo((3000 + 6000) * 1.1);
    const sum = Object.values(r.perPerson).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(r.total);
  });
});

describe("debt payoff", () => {
  const debts = [
    { name: "Card", balance: 3200, annualRate: 24, minPayment: 90 },
    { name: "Store", balance: 900, annualRate: 29, minPayment: 35 },
    { name: "Car", balance: 7500, annualRate: 8, minPayment: 210 },
  ];
  it("avalanche never costs more interest than snowball", () => {
    const a = debtPayoff(debts, 600, "avalanche");
    const s = debtPayoff(debts, 600, "snowball");
    expect(a.feasible && s.feasible).toBe(true);
    expect(a.totalInterest).toBeLessThanOrEqual(s.totalInterest + 1e-6);
    expect(a.order[0]).toBe("Store");
    expect(s.order[0]).toBe("Store");
    expect(Object.keys(a.clearedAt).length).toBe(3);
  });
  it("is infeasible below the minimums", () => {
    expect(debtPayoff(debts, 300, "avalanche").feasible).toBe(false);
  });
});

describe("transfers, runway, categories", () => {
  it("applies the fee before the rate", () => {
    expect(received(500, 1512, 6.2)).toBeCloseTo((500 - 6.2) * 1512);
  });
  it("computes runway with continuing income", () => {
    expect(runwayMonths(420000, 95000)).toBeCloseTo(4.42, 2);
    expect(runwayMonths(1000, 500, 600)).toBe(Infinity);
  });
  it("groups and sorts categories", () => {
    const c = byCategory([
      { category: "Food", amount: 10 },
      { category: "Rides", amount: 30 },
      { category: "Food", amount: 25 },
    ]);
    expect(c[0]).toEqual({ category: "Food", total: 35, count: 2 });
  });
});
