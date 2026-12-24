import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { DEPOSIT_METHODS, QUICK_AMOUNTS, WITHDRAWAL_METHODS } from "@/lib/bank/config";
import { CURRENCY_SYMBOL, formatMoney, maskAccountNumber } from "@/lib/bank/format";
import {
  BankError,
  parseAmount,
  validateAmount,
  validatePin,
  validateWithdrawal,
} from "@/lib/bank/logic";
import type { Transaction, TransactionType } from "@/lib/bank/types";
import { cn } from "@/lib/utils";

import { useBank } from "./bank-provider";
import { FormField } from "./form-field";
import { PageHeader } from "./page-header";
import { PinForm } from "./pin-form";
import { PinInput } from "./pin-input";
import { TypeIcon } from "./transaction-bits";

const COPY = {
  deposit: {
    title: "Deposit money",
    description: "Add funds to your NEXBANK account.",
    methodLabel: "Deposit from",
    submit: "Review deposit",
    confirmTitle: "Confirm deposit",
    confirmAction: "Deposit now",
    done: "Deposit successful",
    verb: "deposited into",
    after: "Balance after deposit",
  },
  withdrawal: {
    title: "Withdraw money",
    description: "Take funds out of your NEXBANK account.",
    methodLabel: "Withdraw to",
    submit: "Review withdrawal",
    confirmTitle: "Confirm withdrawal",
    confirmAction: "Withdraw now",
    done: "Withdrawal successful",
    verb: "withdrawn from",
    after: "Balance after withdrawal",
  },
} as const;

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("tabular text-right", strong ? "text-base font-bold" : "font-medium")}>
        {value}
      </span>
    </div>
  );
}

export function MoneyForm({ kind }: { kind: TransactionType }) {
  const { account, hasPin, deposit, withdraw } = useBank();
  const copy = COPY[kind];
  const methods = kind === "deposit" ? DEPOSIT_METHODS : WITHDRAWAL_METHODS;

  const [amountText, setAmountText] = useState("");
  const [method, setMethod] = useState<string>(methods[0]);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pinSetupOpen, setPinSetupOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<Transaction | null>(null);

  const amount = parseAmount(amountText);
  const balance = account?.balance ?? 0;
  const valid = amount !== null && amount > 0;
  const balanceAfter = valid ? (kind === "deposit" ? balance + amount : balance - amount) : balance;

  function check(value: number | null) {
    return (
      validateAmount(value) ??
      (kind === "withdrawal" && value !== null ? validateWithdrawal(balance, value) : null)
    );
  }

  function changeAmount(raw: string) {
    const cleaned = raw.replace(/[^\d.]/g, "");
    const [whole = "", ...rest] = cleaned.split(".");
    const next = rest.length ? `${whole}.${rest.join("").slice(0, 2)}` : whole;
    setAmountText(next);
    if (error) setError(null);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = check(amount);
    if (problem) {
      setError(problem);
      return;
    }
    setPin("");
    setPinError(null);
    if (hasPin) setConfirmOpen(true);
    else setPinSetupOpen(true);
  }

  async function onConfirm() {
    if (amount === null) return;
    const pinProblem = validatePin(pin);
    if (pinProblem) {
      setPinError("Enter your 4-digit transaction PIN.");
      return;
    }
    setPinError(null);
    setSubmitting(true);
    try {
      const action = kind === "deposit" ? deposit : withdraw;
      const transaction = await action({ amount, method, note, pin });
      setReceipt(transaction);
      setAmountText("");
      setNote("");
      setConfirmOpen(false);
      toast.success(copy.done, {
        description: `${formatMoney(transaction.amount)} ${copy.verb} your account. Ref ${transaction.reference}`,
      });
      setPin("");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Something went wrong.";
      const code = cause instanceof BankError ? cause.code : undefined;
      setPin("");
      if (code === "wrong_pin" || code === "invalid_pin") {
        // Stay on the confirmation so the customer can try the PIN again.
        setPinError(message);
        return;
      }
      setConfirmOpen(false);
      setError(message);
      toast.error("Transaction not completed", { description: message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader title={copy.title} description={copy.description} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <form onSubmit={onSubmit} noValidate className="panel space-y-6 p-5 sm:p-7">
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-background/40 p-4">
            <div className="min-w-0">
              <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                Available balance
              </p>
              {account ? (
                <p className="tabular mt-1 truncate text-xl font-bold">{formatMoney(balance)}</p>
              ) : (
                <Skeleton className="mt-2 h-6 w-36" />
              )}
            </div>
            <TypeIcon type={kind} className="size-11" />
          </div>

          <FormField id="amount" label="Amount" error={error ?? undefined}>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-2xl font-semibold text-muted-foreground">
                {CURRENCY_SYMBOL}
              </span>
              <Input
                id="amount"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                value={amountText}
                onChange={(event) => changeAmount(event.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "amount-error" : undefined}
                className="tabular h-16 pl-11 text-2xl font-bold md:text-2xl"
              />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {QUICK_AMOUNTS.map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={() => changeAmount(String(quick))}
                  className={cn(
                    "tabular rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    amount === quick
                      ? "border-primary bg-primary/15 text-foreground"
                      : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
                  )}
                >
                  {formatMoney(quick).replace(/\.00$/, "")}
                </button>
              ))}
            </div>
          </FormField>

          <FormField id="method" label={copy.methodLabel}>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger id="method" className="h-11 rounded-xl bg-background/50 px-3.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {methods.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField id="note" label="Note (optional)">
            <Input
              id="note"
              value={note}
              maxLength={60}
              placeholder={kind === "deposit" ? "e.g. Salary for December" : "e.g. Rent payment"}
              onChange={(event) => setNote(event.target.value)}
            />
          </FormField>

          <Button type="submit" size="lg" className="w-full" disabled={!account || hasPin === null}>
            {copy.submit}
            <ArrowRight />
          </Button>
        </form>

        <div className="space-y-6">
          <section className="panel p-5 sm:p-6">
            <h2 className="text-sm font-semibold">Summary</h2>
            <div className="mt-3 divide-y divide-border">
              <SummaryRow
                label="Account"
                value={account ? maskAccountNumber(account.number) : "—"}
              />
              <SummaryRow label={copy.methodLabel} value={method} />
              <SummaryRow label="Amount" value={valid ? formatMoney(amount) : formatMoney(0)} />
              <SummaryRow label="Fee" value="Free" />
              <SummaryRow
                label={copy.after}
                value={balanceAfter < 0 ? "Not enough funds" : formatMoney(balanceAfter)}
                strong
              />
            </div>
            <p className="mt-4 flex items-start gap-2.5 rounded-xl bg-background/40 p-3 text-xs text-muted-foreground">
              <ShieldCheck className="mt-px size-4 shrink-0 text-success" />
              You'll confirm with your 4-digit transaction PIN before any money moves.
            </p>
          </section>

          {receipt && (
            <section className="panel border-success/25 p-5 sm:p-6" aria-live="polite">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-success/15 text-success">
                  <CheckCircle2 className="size-5" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold">{copy.done}</h2>
                  <p className="text-xs text-muted-foreground">Ref {receipt.reference}</p>
                </div>
              </div>
              <div className="mt-3 divide-y divide-border">
                <SummaryRow label="Amount" value={formatMoney(receipt.amount)} />
                <SummaryRow label="New balance" value={formatMoney(receipt.balanceAfter)} strong />
              </div>
              <Button asChild variant="outline" className="mt-4 w-full">
                <Link to="/transactions">View transactions</Link>
              </Button>
            </section>
          )}
        </div>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={(open) => !submitting && setConfirmOpen(open)}>
        <AlertDialogContent className="rounded-2xl sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>{copy.confirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              Please check the details below before you continue.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="rounded-2xl border border-border bg-background/50 px-4 py-1">
            <div className="divide-y divide-border">
              <SummaryRow label="Amount" value={formatMoney(amount ?? 0)} strong />
              <SummaryRow label={copy.methodLabel} value={method} />
              {note.trim() && <SummaryRow label="Note" value={note.trim()} />}
              <SummaryRow label={copy.after} value={formatMoney(balanceAfter)} />
            </div>
          </div>
          <FormField id="transaction-pin" label="Transaction PIN" error={pinError ?? undefined}>
            <PinInput
              id="transaction-pin"
              value={pin}
              disabled={submitting}
              onValueChange={(value) => {
                setPin(value);
                if (pinError) setPinError(null);
              }}
              aria-invalid={pinError ? true : undefined}
            />
          </FormField>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submitting} className="rounded-xl">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={submitting || pin.length !== 4}
              onClick={(event) => {
                event.preventDefault();
                void onConfirm();
              }}
            >
              {submitting && <Loader2 className="animate-spin" />}
              {submitting ? "Processing…" : copy.confirmAction}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={pinSetupOpen} onOpenChange={setPinSetupOpen}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create your transaction PIN</DialogTitle>
            <DialogDescription>
              Choose a 4-digit PIN. You'll enter it to confirm every deposit and withdrawal.
            </DialogDescription>
          </DialogHeader>
          <PinForm
            idPrefix="setup-pin"
            onDone={() => {
              setPinSetupOpen(false);
              setConfirmOpen(true);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
