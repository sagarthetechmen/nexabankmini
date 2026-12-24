export type TransactionType = "deposit" | "withdrawal";
export type TransactionStatus = "completed" | "pending" | "failed";

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  /** ISO timestamp */
  date: string;
  status: TransactionStatus;
  description: string;
  method: string;
  reference: string;
  balanceAfter: number;
}

export interface Account {
  number: string;
  type: string;
  ifsc: string;
  branch: string;
  /** ISO timestamp */
  openedAt: string;
  status: "active" | "frozen" | "closed";
  balance: number;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  /** ISO timestamp */
  joinedAt: string;
}

export interface MoveMoneyInput {
  amount: number;
  method: string;
  note: string;
}

/** What a deposit or withdrawal needs: the details plus the 4-digit transaction PIN. */
export interface SecureMoveInput extends MoveMoneyInput {
  pin: string;
}
