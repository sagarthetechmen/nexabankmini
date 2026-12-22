import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

import { buildDemoAccount } from "@/lib/bank/demo-data";
import { BankError, postTransaction } from "@/lib/bank/logic";
import type {
  Account,
  MoveMoneyInput,
  Transaction,
  TransactionType,
  UserProfile,
} from "@/lib/bank/types";

/**
 * The single place the screens get their data from.
 *
 * Today everything lives in memory for the current visit. To connect a backend,
 * replace the body of each action below with the real call and keep the names
 * and return values: no screen needs to change.
 */
interface BankContextValue {
  user: UserProfile | null;
  account: Account | null;
  transactions: Transaction[];
  /** True while the account and its transactions are being fetched. */
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (values: { fullName: string; email: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  deposit: (input: MoveMoneyInput) => Promise<Transaction>;
  withdraw: (input: MoveMoneyInput) => Promise<Transaction>;
  updateProfile: (patch: Pick<UserProfile, "fullName" | "phone" | "city">) => Promise<void>;
}

const BankContext = createContext<BankContextValue | null>(null);

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function nameFromEmail(email: string) {
  const words = (email.split("@")[0] ?? "")
    .split(/[._\-+\d]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
  return words.join(" ") || "NEXBANK Customer";
}

function randomDigits(length: number) {
  let out = "";
  for (let i = 0; i < length; i += 1) out += Math.floor(Math.random() * 10);
  return out;
}

export function BankProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const latest = useRef({ account, transactions });
  latest.current = { account, transactions };
  const session = useRef(0);

  const signIn = useCallback(async (email: string, _password: string) => {
    await delay(700);
    const now = new Date();
    const ticket = (session.current += 1);
    const demo = buildDemoAccount(now);
    setUser({
      id: crypto.randomUUID(),
      fullName: nameFromEmail(email),
      email: email.trim().toLowerCase(),
      phone: "",
      city: "",
      joinedAt: demo.account.openedAt,
    });
    setAccount(null);
    setTransactions([]);
    setIsLoading(true);
    void delay(900).then(() => {
      if (session.current !== ticket) return;
      setAccount(demo.account);
      setTransactions(demo.transactions);
      setIsLoading(false);
    });
  }, []);

  const signUp = useCallback(
    async (values: { fullName: string; email: string; password: string }) => {
      await delay(900);
      const now = new Date().toISOString();
      session.current += 1;
      setUser({
        id: crypto.randomUUID(),
        fullName: values.fullName.trim(),
        email: values.email.trim().toLowerCase(),
        phone: "",
        city: "",
        joinedAt: now,
      });
      setAccount({
        number: `50${randomDigits(10)}`,
        type: "Savings account",
        ifsc: "NEXB0001024",
        branch: "Bengaluru Main",
        openedAt: now,
        status: "active",
        balance: 0,
      });
      setTransactions([]);
      setIsLoading(false);
    },
    [],
  );

  const signOut = useCallback(async () => {
    await delay(400);
    session.current += 1;
    setUser(null);
    setAccount(null);
    setTransactions([]);
    setIsLoading(false);
  }, []);

  const requestPasswordReset = useCallback(async (_email: string) => {
    await delay(900);
  }, []);

  const move = useCallback(async (type: TransactionType, input: MoveMoneyInput) => {
    await delay(900);
    const current = latest.current.account;
    if (!current) throw new BankError("Your account is still loading. Please try again.");
    const result = postTransaction(current, type, input, {
      id: crypto.randomUUID(),
      reference: `NXB${Date.now().toString().slice(-8)}`,
      date: new Date().toISOString(),
    });
    setAccount(result.account);
    setTransactions((previous) => [result.transaction, ...previous]);
    return result.transaction;
  }, []);

  const deposit = useCallback((input: MoveMoneyInput) => move("deposit", input), [move]);
  const withdraw = useCallback((input: MoveMoneyInput) => move("withdrawal", input), [move]);

  const updateProfile = useCallback(
    async (patch: Pick<UserProfile, "fullName" | "phone" | "city">) => {
      await delay(700);
      setUser((previous) => (previous ? { ...previous, ...patch } : previous));
    },
    [],
  );

  const value = useMemo<BankContextValue>(
    () => ({
      user,
      account,
      transactions,
      isLoading,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      deposit,
      withdraw,
      updateProfile,
    }),
    [
      user,
      account,
      transactions,
      isLoading,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      deposit,
      withdraw,
      updateProfile,
    ],
  );

  return <BankContext.Provider value={value}>{children}</BankContext.Provider>;
}

export function useBank() {
  const value = useContext(BankContext);
  if (!value) throw new Error("useBank must be used inside <BankProvider>");
  return value;
}
