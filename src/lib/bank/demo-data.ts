import type { Account, Transaction, TransactionStatus, TransactionType } from "./types";

/**
 * Sample history shown after signing in while the app has no backend.
 * Delete this file once accounts and transactions come from the database.
 */
type Row = [
  daysAgo: number,
  type: TransactionType,
  amount: number,
  description: string,
  method: string,
  status?: TransactionStatus,
];

const ROWS: Row[] = [
  [172, "deposit", 85000, "Opening deposit", "Bank transfer"],
  [165, "withdrawal", 18500, "Rent payment", "Bank transfer"],
  [158, "withdrawal", 4000, "Cash withdrawal", "ATM withdrawal"],
  [149, "deposit", 62000, "Salary credit", "Bank transfer"],
  [143, "withdrawal", 6850.5, "Electricity and internet", "UPI"],
  [134, "withdrawal", 18500, "Rent payment", "Bank transfer"],
  [127, "withdrawal", 12000, "Travel booking", "UPI"],
  [118, "deposit", 62000, "Salary credit", "Bank transfer"],
  [112, "deposit", 7500, "Freelance payment", "UPI"],
  [104, "withdrawal", 18500, "Rent payment", "Bank transfer"],
  [97, "withdrawal", 9240, "Insurance premium", "Bank transfer"],
  [88, "deposit", 62000, "Salary credit", "Bank transfer"],
  [81, "withdrawal", 5000, "Cash withdrawal", "ATM withdrawal"],
  [73, "withdrawal", 18500, "Rent payment", "Bank transfer"],
  [66, "withdrawal", 22000, "Laptop purchase", "UPI"],
  [57, "deposit", 64500, "Salary credit", "Bank transfer"],
  [51, "deposit", 12000, "Cash deposit at branch", "Cash deposit"],
  [43, "withdrawal", 18500, "Rent payment", "Bank transfer"],
  [36, "withdrawal", 7399, "Groceries and dining", "UPI"],
  [27, "deposit", 64500, "Salary credit", "Bank transfer"],
  [20, "withdrawal", 40000, "Transfer to external account", "Bank transfer", "failed"],
  [14, "withdrawal", 18500, "Rent payment", "Bank transfer"],
  [9, "withdrawal", 3000, "Cash withdrawal", "ATM withdrawal"],
  [5, "deposit", 9800, "Freelance payment", "UPI"],
  [2, "withdrawal", 2450, "Mobile and broadband", "UPI"],
  [0, "deposit", 15000, "Transfer from savings", "Bank transfer"],
];

const DAY = 86_400_000;

export function buildDemoAccount(now: Date): { account: Account; transactions: Transaction[] } {
  let balance = 0;
  const transactions = ROWS.map(([daysAgo, type, amount, description, method, status], index) => {
    const completed = (status ?? "completed") === "completed";
    if (completed) balance = Math.round((balance + (type === "deposit" ? amount : -amount)) * 100) / 100;
    const date = new Date(now.getTime() - daysAgo * DAY - (((index * 37) % 170) + 5) * 60_000);
    return {
      id: `demo-${index}`,
      type,
      amount,
      date: date.toISOString(),
      status: status ?? "completed",
      description,
      method,
      reference: `NXB${20481000 + index * 7919}`,
      balanceAfter: balance,
    } satisfies Transaction;
  }).reverse();

  return {
    account: {
      number: "502188403317",
      type: "Savings account",
      ifsc: "NEXB0001024",
      branch: "Bengaluru Main",
      openedAt: new Date(now.getTime() - 172 * DAY).toISOString(),
      status: "active",
      balance,
    },
    transactions,
  };
}
