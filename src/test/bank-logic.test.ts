import { describe, expect, it } from "vitest";
import {
  BankError,
  failureMessage,
  monthlySeries,
  parseAmount,
  postTransaction,
  summarize,
  validateAmount,
  validatePin,
} from "@/lib/bank/logic";
import type { Account, Transaction } from "@/lib/bank/types";

const account: Account = {
  number: "502188403317",
  type: "Savings account",
  ifsc: "NEXB0001024",
  branch: "Bengaluru Main",
  openedAt: "2026-01-01T00:00:00.000Z",
  status: "active",
  balance: 1000,
};
const meta = { id: "t1", reference: "NXB1", date: "2026-12-22T10:00:00.000Z" };
const input = (amount: number) => ({ amount, method: "UPI", note: "" });

const tx = (over: Partial<Transaction>): Transaction => ({
  id: "x",
  type: "deposit",
  amount: 100,
  date: "2026-12-10T10:00:00.000Z",
  status: "completed",
  description: "",
  method: "UPI",
  reference: "r",
  balanceAfter: 0,
  ...over,
});

describe("moving money", () => {
  it("adds a deposit to the balance", () => {
    const result = postTransaction(account, "deposit", input(250.5), meta);
    expect(result.account.balance).toBe(1250.5);
    expect(result.transaction.balanceAfter).toBe(1250.5);
    expect(result.transaction.status).toBe("completed");
  });

  it("takes a withdrawal off the balance, down to zero", () => {
    expect(postTransaction(account, "withdrawal", input(1000), meta).account.balance).toBe(0);
  });

  it("refuses a withdrawal larger than the balance", () => {
    expect(() => postTransaction(account, "withdrawal", input(1000.01), meta)).toThrow(BankError);
  });

  it("refuses zero, negative and sub-paisa amounts", () => {
    expect(validateAmount(0)).not.toBeNull();
    expect(validateAmount(-5)).not.toBeNull();
    expect(validateAmount(10.999)).not.toBeNull();
    expect(validateAmount(null)).not.toBeNull();
    expect(validateAmount(10.99)).toBeNull();
  });

  it("reads typed amounts", () => {
    expect(parseAmount("1,250.50")).toBe(1250.5);
    expect(parseAmount("abc")).toBeNull();
    expect(parseAmount("")).toBeNull();
  });
});

describe("totals", () => {
  it("leaves failed transactions out of the totals but in the count", () => {
    const summary = summarize([
      tx({ amount: 500 }),
      tx({ type: "withdrawal", amount: 200 }),
      tx({ type: "withdrawal", amount: 900, status: "failed" }),
    ]);
    expect(summary.totalDeposits).toBe(500);
    expect(summary.totalWithdrawals).toBe(200);
    expect(summary.count).toBe(3);
  });

  it("groups completed transactions by month", () => {
    const series = monthlySeries(
      [
        tx({ amount: 500 }),
        tx({ type: "withdrawal", amount: 200, date: "2026-11-05T10:00:00.000Z" }),
        tx({ amount: 999, date: "2025-01-05T10:00:00.000Z" }),
      ],
      new Date(2026, 11, 22),
      6,
    );
    expect(series).toHaveLength(6);
    expect(series[5]?.deposits).toBe(500);
    expect(series[4]?.withdrawals).toBe(200);
    expect(series.reduce((sum, p) => sum + p.deposits, 0)).toBe(500);
  });
});

describe("transaction PIN and refusals", () => {
  it("accepts only four digits as a PIN", () => {
    expect(validatePin("1234")).toBeNull();
    expect(validatePin("123")).not.toBeNull();
    expect(validatePin("12345")).not.toBeNull();
    expect(validatePin("12a4")).not.toBeNull();
  });

  it("says clearly when funds are insufficient", () => {
    expect(failureMessage("insufficient_funds")).toMatch(/insufficient funds/i);
  });

  it("tells the customer how many PIN attempts are left and when a lock ends", () => {
    expect(failureMessage("wrong_pin", { attemptsLeft: 1 })).toBe("Incorrect PIN. 1 attempt left.");
    const now = new Date("2026-12-23T10:00:00.000Z");
    expect(failureMessage("pin_locked", { lockedUntil: "2026-12-23T10:15:00.000Z" }, now)).toMatch(
      /15 minutes/,
    );
  });
});
