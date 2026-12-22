import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, ReceiptText, Search, SearchX } from "lucide-react";
import { useMemo } from "react";

import { useBank } from "@/components/bank/bank-provider";
import { EmptyState } from "@/components/bank/empty-state";
import { PageHeader } from "@/components/bank/page-header";
import {
  Amount,
  StatusBadge,
  TransactionRow,
  TypeIcon,
  TypeLabel,
} from "@/components/bank/transaction-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatMoney, formatTime } from "@/lib/bank/format";
import type { TransactionType } from "@/lib/bank/types";
import { cn } from "@/lib/utils";

type TransactionSearch = { type?: TransactionType; q?: string; page?: number };

const PAGE_SIZE = 10;

function buildSearch(type: TransactionType | undefined, q: string, page: number) {
  const search: TransactionSearch = {};
  if (type) search.type = type;
  if (q) search.q = q;
  if (page > 1) search.page = page;
  return search;
}

export const Route = createFileRoute("/_authenticated/transactions")({
  validateSearch: (search: Record<string, unknown>): TransactionSearch => {
    const type = search["type"];
    const q = search["q"];
    const page = Number(search["page"]);
    return buildSearch(
      type === "deposit" || type === "withdrawal" ? type : undefined,
      typeof q === "string" ? q : typeof q === "number" ? String(q) : "",
      Number.isInteger(page) ? page : 1,
    );
  },
  head: () => ({
    meta: [
      { title: "Transaction history · NEXBANK" },
      { name: "description", content: "Search and filter every NEXBANK deposit and withdrawal." },
      { property: "og:title", content: "Transaction history · NEXBANK" },
      {
        property: "og:description",
        content: "Search and filter every NEXBANK deposit and withdrawal.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TransactionsPage,
});

const FILTERS: Array<{ label: string; value: TransactionType | undefined }> = [
  { label: "All", value: undefined },
  { label: "Deposits", value: "deposit" },
  { label: "Withdrawals", value: "withdrawal" },
];

function TransactionsPage() {
  const { account, transactions, isLoading } = useBank();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const q = search.q ?? "";
  const loading = isLoading || !account;

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (search.type && tx.type !== search.type) return false;
      if (!needle) return true;
      return [tx.description, tx.method, tx.reference, tx.status]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [transactions, search.type, q]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(search.page ?? 1, 1), pages);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const go = (type: TransactionType | undefined, text: string, nextPage: number) =>
    void navigate({ to: ".", search: buildSearch(type, text, nextPage), replace: true });

  return (
    <>
      <PageHeader
        title="Transaction history"
        description="Every deposit and withdrawal on your account."
      />

      <section className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div
            role="group"
            aria-label="Filter by type"
            className="inline-flex w-full rounded-xl border border-border bg-background/40 p-1 sm:w-auto"
          >
            {FILTERS.map((filter) => {
              const active = search.type === filter.value;
              return (
                <button
                  key={filter.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => go(filter.value, q, 1)}
                  className={cn(
                    "flex-1 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors sm:flex-none",
                    active
                      ? "bg-primary text-primary-foreground shadow-glow"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
          <div className="relative sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search transactions"
              placeholder="Search description or reference"
              value={q}
              onChange={(event) => go(search.type, event.target.value, 1)}
              className="h-10 pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-4 p-5">
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <div key={row} className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="h-5 w-24" />
              </div>
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No transactions yet"
            description="Deposits and withdrawals will show up here as soon as you make one."
            action={
              <Button asChild>
                <Link to="/deposit">Make a deposit</Link>
              </Button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No matching transactions"
            description="Try a different search or clear the filters."
            action={
              <Button variant="outline" onClick={() => go(undefined, "", 1)}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Transaction</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="pr-5 text-right">Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((tx) => (
                    <TableRow key={tx.id} className="transition-colors hover:bg-accent/30">
                      <TableCell className="py-3.5 pl-5">
                        <div className="flex items-center gap-3">
                          <TypeIcon type={tx.type} className="size-9" />
                          <div className="min-w-0">
                            <p className="max-w-52 truncate font-semibold">{tx.description}</p>
                            <p className="text-xs text-muted-foreground">{tx.method}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <TypeLabel type={tx.type} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(tx.date)}
                        <span className="block text-xs text-muted-foreground">
                          {formatTime(tx.date)}
                        </span>
                      </TableCell>
                      <TableCell className="tabular text-muted-foreground">{tx.reference}</TableCell>
                      <TableCell>
                        <StatusBadge status={tx.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Amount transaction={tx} />
                      </TableCell>
                      <TableCell className="tabular pr-5 text-right text-muted-foreground">
                        {formatMoney(tx.balanceAfter)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul className="divide-y divide-border px-4 md:hidden">
              {visible.map((tx) => (
                <TransactionRow key={tx.id} transaction={tx} />
              ))}
            </ul>

            <div className="flex items-center justify-between gap-3 border-t border-border p-4 sm:px-5">
              <p className="text-sm text-muted-foreground">
                Showing {(page - 1) * PAGE_SIZE + 1}–{(page - 1) * PAGE_SIZE + visible.length} of{" "}
                {filtered.length}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => go(search.type, q, page - 1)}
                >
                  <ChevronLeft />
                </Button>
                <span className="tabular px-1 text-sm font-medium">
                  {page} / {pages}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Next page"
                  disabled={page >= pages}
                  onClick={() => go(search.type, q, page + 1)}
                >
                  <ChevronRight />
                </Button>
              </div>
            </div>
          </>
        )}
      </section>
    </>
  );
}
