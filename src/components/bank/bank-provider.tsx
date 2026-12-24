import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { ACCOUNT_DEFAULTS } from "@/lib/bank/config";
import { BankError, failureMessage, validateAmount, validatePin } from "@/lib/bank/logic";
import type {
  Account,
  SecureMoveInput,
  Transaction,
  TransactionStatus,
  TransactionType,
  UserProfile,
} from "@/lib/bank/types";

/**
 * The single place the screens get their data from.
 *
 * Everything here talks to the NEXBANK backend as the signed-in customer. Balances only
 * ever change inside the database's deposit and withdraw actions, never in the browser.
 */
export type AuthStatus = "loading" | "signedOut" | "signedIn";

interface BankContextValue {
  /** Whether we know yet if someone is signed in. */
  status: AuthStatus;
  user: UserProfile | null;
  account: Account | null;
  transactions: Transaction[];
  /** True while the account and its transactions are being fetched. */
  isLoading: boolean;
  /** Whether the customer has created a transaction PIN; null until known. */
  hasPin: boolean | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (values: {
    fullName: string;
    email: string;
    password: string;
  }) => Promise<{ needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  /** Creates the PIN, or changes it when the current PIN is given. */
  setPin: (newPin: string, currentPin?: string) => Promise<void>;
  deposit: (input: SecureMoveInput) => Promise<Transaction>;
  withdraw: (input: SecureMoveInput) => Promise<Transaction>;
  updateProfile: (patch: Pick<UserProfile, "fullName" | "phone" | "city">) => Promise<void>;
}

const BankContext = createContext<BankContextValue | null>(null);

const PAGE = 1000;

interface TransactionRow {
  id: string;
  transaction_type: string;
  amount: number;
  balance_after: number;
  status: string;
  description: string;
  method: string;
  reference: string;
  created_at: string;
}

interface ActionResult {
  ok: boolean;
  code?: string;
  attempts_left?: number;
  locked_until?: string;
  transaction?: TransactionRow;
}

function toTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    type: row.transaction_type as TransactionType,
    amount: Number(row.amount),
    date: row.created_at,
    status: row.status as TransactionStatus,
    description: row.description,
    method: row.method,
    reference: row.reference,
    balanceAfter: Number(row.balance_after),
  };
}

function refusal(result: ActionResult) {
  return new BankError(
    failureMessage(result.code, {
      attemptsLeft: result.attempts_left,
      lockedUntil: result.locked_until,
    }),
    result.code,
  );
}

function nameFromEmail(email: string) {
  const words = (email.split("@")[0] ?? "")
    .split(/[._\-+\d]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
  return words.join(" ") || "NEXBANK Customer";
}

export function BankProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [session, setSession] = useState<{ id: string; email: string; createdAt: string } | null>(
    null,
  );
  const [user, setUser] = useState<UserProfile | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasPin, setHasPin] = useState<boolean | null>(null);

  const userRef = useRef(user);
  userRef.current = user;

  // Follow the saved session: this is what keeps people signed in across refreshes.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, current) => {
      if (event === "TOKEN_REFRESHED") return;
      const next = current?.user;
      setSession((previous) => {
        if (!next) return null;
        if (previous?.id === next.id) return previous;
        return { id: next.id, email: next.email ?? "", createdAt: next.created_at };
      });
      setStatus(next ? "signedIn" : "signedOut");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Load the signed-in customer's own profile, account, PIN state and ledger.
  useEffect(() => {
    setUser(null);
    setAccount(null);
    setTransactions([]);
    setHasPin(null);
    if (!session) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    void (async () => {
      try {
        const [profile, bank, pin] = await Promise.all([
          supabase
            .from("profiles")
            .select("id, full_name, email, phone, city, created_at")
            .eq("id", session.id)
            .maybeSingle(),
          supabase
            .from("bank_accounts")
            .select("id, account_number, balance, status, created_at")
            .eq("user_id", session.id)
            .maybeSingle(),
          supabase.rpc("has_transaction_pin"),
        ]);
        if (cancelled) return;
        if (profile.error) throw profile.error;
        if (bank.error) throw bank.error;
        if (pin.error) throw pin.error;

        setUser({
          id: session.id,
          fullName: profile.data?.full_name || nameFromEmail(session.email),
          email: profile.data?.email || session.email,
          phone: profile.data?.phone ?? "",
          city: profile.data?.city ?? "",
          joinedAt: profile.data?.created_at ?? session.createdAt,
        });
        setHasPin(pin.data === true);
        if (!bank.data) throw new Error("No bank account found for this customer");

        const rows: TransactionRow[] = [];
        for (let from = 0; ; from += PAGE) {
          const page = await supabase
            .from("transactions")
            .select(
              "id, transaction_type, amount, balance_after, status, description, method, reference, created_at",
            )
            .eq("account_id", bank.data.id)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .range(from, from + PAGE - 1);
          if (cancelled) return;
          if (page.error) throw page.error;
          rows.push(...page.data);
          if (page.data.length < PAGE) break;
        }

        setAccount({
          ...ACCOUNT_DEFAULTS,
          number: bank.data.account_number,
          openedAt: bank.data.created_at,
          status: bank.data.status as Account["status"],
          balance: Number(bank.data.balance),
        });
        setTransactions(rows.map(toTransaction));
      } catch (cause) {
        if (cancelled) return;
        console.error(cause);
        // Keep the app usable enough to sign out and retry.
        setUser(
          (previous) =>
            previous ?? {
              id: session.id,
              fullName: nameFromEmail(session.email),
              email: session.email,
              phone: "",
              city: "",
              joinedAt: session.createdAt,
            },
        );
        toast.error("Couldn't load your account", {
          description: "Check your connection and refresh the page.",
        });
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [session]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (!error) return;
    if (error.code === "email_not_confirmed") {
      throw new BankError(
        "Please confirm your email first. We sent you a link when you opened your account.",
        error.code,
      );
    }
    if (error.code === "invalid_credentials") {
      throw new BankError("That email or password isn't right.", error.code);
    }
    throw new BankError("We couldn't sign you in. Please try again.", error.code);
  }, []);

  const signUp = useCallback(
    async (values: { fullName: string; email: string; password: string }) => {
      const { data, error } = await supabase.auth.signUp({
        email: values.email.trim().toLowerCase(),
        password: values.password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { full_name: values.fullName.trim() },
        },
      });
      if (error) {
        if (error.code === "user_already_exists") {
          throw new BankError(
            "An account with this email already exists. Try signing in.",
            error.code,
          );
        }
        if (error.code === "weak_password") {
          throw new BankError("Please choose a stronger password.", error.code);
        }
        if (error.code === "over_email_send_rate_limit") {
          throw new BankError(
            "Too many attempts. Please wait a few minutes and try again.",
            error.code,
          );
        }
        throw new BankError("We couldn't create your account. Please try again.", error.code);
      }
      return { needsEmailConfirmation: !data.session };
    },
    [],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      throw new BankError(
        error.code === "over_email_send_rate_limit"
          ? "Too many requests. Please wait a few minutes and try again."
          : "We couldn't send the reset link. Please try again.",
        error.code,
      );
    }
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      throw new BankError(
        error.code === "same_password"
          ? "Choose a password you haven't used before."
          : "We couldn't update your password. Please request a new reset link.",
        error.code,
      );
    }
  }, []);

  const setPin = useCallback(async (newPin: string, currentPin?: string) => {
    const problem = validatePin(newPin);
    if (problem) throw new BankError(problem, "invalid_pin");
    const { data, error } = await supabase.rpc(
      "set_transaction_pin",
      currentPin === undefined
        ? { p_new_pin: newPin }
        : { p_new_pin: newPin, p_current_pin: currentPin },
    );
    if (error) throw new BankError(failureMessage(undefined));
    const result = data as unknown as ActionResult;
    if (!result.ok) {
      if (result.code === "pin_exists") setHasPin(true);
      throw refusal(result);
    }
    setHasPin(true);
  }, []);

  const move = useCallback(async (type: TransactionType, input: SecureMoveInput) => {
    const problem = validateAmount(input.amount);
    if (problem) throw new BankError(problem, "invalid_amount");
    const pinProblem = validatePin(input.pin);
    if (pinProblem) throw new BankError(pinProblem, "invalid_pin");

    const { data, error } = await supabase.rpc(
      type === "deposit" ? "deposit_money" : "withdraw_money",
      { p_amount: input.amount, p_pin: input.pin, p_method: input.method, p_note: input.note },
    );
    if (error) throw new BankError(failureMessage(undefined));
    const result = data as unknown as ActionResult;
    if (!result.ok || !result.transaction) throw refusal(result);

    const transaction = toTransaction(result.transaction);
    setAccount((previous) =>
      previous ? { ...previous, balance: transaction.balanceAfter } : previous,
    );
    setTransactions((previous) => [transaction, ...previous]);
    return transaction;
  }, []);

  const deposit = useCallback((input: SecureMoveInput) => move("deposit", input), [move]);
  const withdraw = useCallback((input: SecureMoveInput) => move("withdrawal", input), [move]);

  const updateProfile = useCallback(
    async (patch: Pick<UserProfile, "fullName" | "phone" | "city">) => {
      const current = userRef.current;
      if (!current) throw new BankError("Please sign in again.");
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: patch.fullName.trim(),
          phone: patch.phone.trim(),
          city: patch.city.trim(),
        })
        .eq("id", current.id);
      if (error) throw new BankError("We couldn't save your profile. Please try again.");
      setUser((previous) => (previous ? { ...previous, ...patch } : previous));
    },
    [],
  );

  const value = useMemo<BankContextValue>(
    () => ({
      status,
      user,
      account,
      transactions,
      isLoading,
      hasPin,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
      setPin,
      deposit,
      withdraw,
      updateProfile,
    }),
    [
      status,
      user,
      account,
      transactions,
      isLoading,
      hasPin,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
      setPin,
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
