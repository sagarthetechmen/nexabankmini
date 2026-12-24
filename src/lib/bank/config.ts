/** Display settings for money and dates. The owner chose Indian rupees. */
export const CURRENCY = "INR";
export const LOCALE = "en-IN";

export const DEPOSIT_METHODS = ["Bank transfer", "UPI", "Debit card", "Cash deposit"] as const;
export const WITHDRAWAL_METHODS = ["Bank transfer", "UPI", "ATM withdrawal"] as const;
export const QUICK_AMOUNTS = [1000, 5000, 10000, 25000] as const;

/** Details every NEXBANK account shares; the database keeps the number, balance and status. */
export const ACCOUNT_DEFAULTS = {
  type: "Savings account",
  ifsc: "NEXB0001024",
  branch: "Bengaluru Main",
} as const;
