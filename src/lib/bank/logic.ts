import type { Account, MoveMoneyInput, Transaction, TransactionType } from "./types";

/** The rules for moving money. Pure functions, so the same rules hold whatever stores the data. */

export class BankError extends Error {
  /** Short machine-readable reason, e.g. "wrong_pin" or "insufficient_funds". */
  readonly code: string | undefined;
  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Turns what was typed ("1,250.50") into a number, or null when it isn't one. */
export function parseAmount(raw: string): number | null {
  const cleaned = raw.replace(/[,\s]/g, "");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  return Number(cleaned);
}

export function validateAmount(amount: number | null): string | null {
  if (amount === null || !Number.isFinite(amount)) return "Enter an amount.";
  if (amount <= 0) return "Amount must be greater than zero.";
  if (round2(amount) !== amount) return "Use at most two decimal places.";
  return null;
}

export function validateWithdrawal(balance: number, amount: number): string | null {
  if (amount > balance) return "This is more than your available balance.";
  return null;
}

/** A transaction PIN is exactly four digits. */
export function validatePin(pin: string): string | null {
  return /^\d{4}$/.test(pin) ? null : "Your PIN must be exactly 4 digits.";
}

/** Turns the reason the bank refused an action into the message the customer reads. */
export function failureMessage(
  code: string | undefined,
  details: { attemptsLeft?: number | undefined; lockedUntil?: string | undefined } = {},
  now: Date = new Date(),
): string {
  switch (code) {
    case "insufficient_funds":
      return "Insufficient funds. This is more than your available balance.";
    case "wrong_pin": {
      const left = details.attemptsLeft;
      if (left === undefined) return "Incorrect PIN.";
      return `Incorrect PIN. ${left} ${left === 1 ? "attempt" : "attempts"} left.`;
    }
    case "pin_locked": {
      const until = details.lockedUntil ? new Date(details.lockedUntil).getTime() : NaN;
      const minutes = Number.isFinite(until)
        ? Math.max(1, Math.ceil((until - now.getTime()) / 60_000))
        : 15;
      return `Too many incorrect PINs. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
    }
    case "pin_not_set":
      return "Create your transaction PIN first.";
    case "pin_exists":
      return "You already have a PIN. Enter your current PIN to change it.";
    case "invalid_pin":
      return "Your PIN must be exactly 4 digits.";
    case "invalid_amount":
      return "Enter a valid amount.";
    case "account_inactive":
      return "Your account isn't active, so money can't be moved right now.";
    case "account_not_found":
      return "We couldn't find your account. Please sign in again.";
    case "balance_limit":
      return "This deposit would take your balance over the account limit.";
    default:
      return "Something went wrong. Please try again.";
  }
}

export function postTransaction(
  account: Account,
  type: TransactionType,
  input: MoveMoneyInput,
  meta: { id: string; reference: string; date: string },
): { account: Account; transaction: Transaction } {
  const problem =
    validateAmount(input.amount) ??
    (type === "withdrawal" ? validateWithdrawal(account.balance, input.amount) : null);
  if (problem) throw new BankError(problem);

  const balance = round2(
    type === "deposit" ? account.balance + input.amount : account.balance - input.amount,
  );
  const fallback = type === "deposit" ? "Deposit" : "Withdrawal";
  return {
    account: { ...account, balance },
    transaction: {
      id: meta.id,
      type,
      amount: input.amount,
      date: meta.date,
      status: "completed",
      description: input.note.trim() || `${fallback} via ${input.method}`,
      method: input.method,
      reference: meta.reference,
      balanceAfter: balance,
    },
  };
}

export interface Summary {
  totalDeposits: number;
  totalWithdrawals: number;
  depositCount: number;
  withdrawalCount: number;
  count: number;
}

/** Totals count completed transactions only; the count covers every transaction. */
export function summarize(transactions: Transaction[]): Summary {
  const summary: Summary = {
    totalDeposits: 0,
    totalWithdrawals: 0,
    depositCount: 0,
    withdrawalCount: 0,
    count: transactions.length,
  };
  for (const tx of transactions) {
    if (tx.status !== "completed") continue;
    if (tx.type === "deposit") {
      summary.totalDeposits = round2(summary.totalDeposits + tx.amount);
      summary.depositCount += 1;
    } else {
      summary.totalWithdrawals = round2(summary.totalWithdrawals + tx.amount);
      summary.withdrawalCount += 1;
    }
  }
  return summary;
}

export interface MonthPoint {
  key: string;
  label: string;
  deposits: number;
  withdrawals: number;
}

/** Completed deposits and withdrawals for each of the last `months` calendar months. */
export function monthlySeries(transactions: Transaction[], now: Date, months = 6): MonthPoint[] {
  const points: MonthPoint[] = [];
  for (let back = months - 1; back >= 0; back -= 1) {
    const start = new Date(now.getFullYear(), now.getMonth() - back, 1);
    points.push({
      key: `${start.getFullYear()}-${start.getMonth()}`,
      label: start.toLocaleDateString("en-IN", { month: "short" }),
      deposits: 0,
      withdrawals: 0,
    });
  }
  for (const tx of transactions) {
    if (tx.status !== "completed") continue;
    const date = new Date(tx.date);
    const point = points.find((p) => p.key === `${date.getFullYear()}-${date.getMonth()}`);
    if (!point) continue;
    if (tx.type === "deposit") point.deposits = round2(point.deposits + tx.amount);
    else point.withdrawals = round2(point.withdrawals + tx.amount);
  }
  return points;
}
