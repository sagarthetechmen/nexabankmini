import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

import { formatDate, formatMoney, formatTime } from "@/lib/bank/format";
import type { Transaction, TransactionStatus, TransactionType } from "@/lib/bank/types";
import { cn } from "@/lib/utils";

export function TypeIcon({ type, className }: { type: TransactionType; className?: string }) {
  const Icon = type === "deposit" ? ArrowDownLeft : ArrowUpRight;
  return (
    <span
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-xl",
        type === "deposit" ? "bg-success/12 text-success" : "bg-primary/14 text-primary-glow",
        className,
      )}
    >
      <Icon className="size-[1.1rem]" />
    </span>
  );
}

const STATUS: Record<TransactionStatus, { label: string; className: string }> = {
  completed: { label: "Completed", className: "bg-success/12 text-success" },
  pending: { label: "Pending", className: "bg-warning/12 text-warning" },
  failed: { label: "Failed", className: "bg-destructive/12 text-destructive" },
};

export function StatusBadge({ status }: { status: TransactionStatus }) {
  const config = STATUS[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        config.className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {config.label}
    </span>
  );
}

export function TypeLabel({ type }: { type: TransactionType }) {
  return <>{type === "deposit" ? "Deposit" : "Withdrawal"}</>;
}

export function Amount({
  transaction,
  className,
}: {
  transaction: Transaction;
  className?: string;
}) {
  const deposit = transaction.type === "deposit";
  return (
    <span
      className={cn(
        "tabular font-semibold whitespace-nowrap",
        transaction.status === "failed"
          ? "text-muted-foreground line-through"
          : deposit
            ? "text-success"
            : "text-foreground",
        className,
      )}
    >
      {deposit ? "+" : "−"}
      {formatMoney(transaction.amount)}
    </span>
  );
}

/** One transaction as a row: used in the dashboard list and on phones. */
export function TransactionRow({ transaction }: { transaction: Transaction }) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3.5">
      <TypeIcon type={transaction.type} />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{transaction.description}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          <TypeLabel type={transaction.type} /> · {formatDate(transaction.date)},{" "}
          {formatTime(transaction.date)}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1.5">
        <Amount transaction={transaction} className="text-sm" />
        <StatusBadge status={transaction.status} />
      </div>
    </li>
  );
}
