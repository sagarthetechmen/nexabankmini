import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowUpFromLine, Copy, ShieldCheck } from "lucide-react";
import { useMemo } from "react";
import { toast } from "sonner";

import { useBank } from "@/components/bank/bank-provider";
import { PageHeader } from "@/components/bank/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatAccountNumber, formatDate, formatMoney } from "@/lib/bank/format";
import { summarize } from "@/lib/bank/logic";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({
    meta: [
      { title: "My account · NEXBANK" },
      { name: "description", content: "Your NEXBANK account number, branch details and totals." },
      { property: "og:title", content: "My account · NEXBANK" },
      {
        property: "og:description",
        content: "Your NEXBANK account number, branch details and totals.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { user, account, transactions, isLoading } = useBank();
  const summary = useMemo(() => summarize(transactions), [transactions]);
  const loading = isLoading || !account;

  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Couldn't copy", { description: "Select the text and copy it manually." });
    }
  }

  const details = account
    ? [
        { label: "Account holder", value: user?.fullName ?? "—" },
        { label: "Account number", value: formatAccountNumber(account.number), copy: account.number },
        { label: "Account type", value: account.type },
        { label: "IFSC code", value: account.ifsc, copy: account.ifsc },
        { label: "Branch", value: account.branch },
        { label: "Opened on", value: formatDate(account.openedAt) },
      ]
    : [];

  return (
    <>
      <PageHeader title="My account" description="Your account details and totals." />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="space-y-6">
          <section className="relative flex aspect-[1.6/1] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-primary p-6 text-primary-foreground shadow-glow">
            <div className="pointer-events-none absolute -top-20 -right-14 size-64 rounded-full bg-primary-foreground/10 blur-2xl" />
            <div className="relative flex items-center justify-between">
              <span className="text-sm font-extrabold tracking-[0.14em]">NEXBANK</span>
              <span className="rounded-full bg-primary-foreground/15 px-3 py-1 text-xs font-semibold">
                {account?.type ?? "Savings account"}
              </span>
            </div>
            <div className="relative">
              <p className="text-xs opacity-80">Available balance</p>
              {loading ? (
                <Skeleton className="mt-2 h-9 w-48 bg-primary-foreground/20" />
              ) : (
                <p className="tabular mt-1 text-3xl font-extrabold">{formatMoney(account.balance)}</p>
              )}
            </div>
            <div className="relative flex items-end justify-between gap-3">
              <span className="tabular text-sm tracking-[0.18em]">
                {account ? formatAccountNumber(account.number) : "•••• •••• ••••"}
              </span>
              <span className="truncate text-sm font-semibold">{user?.fullName}</span>
            </div>
          </section>

          <div className="grid grid-cols-2 gap-3">
            <Button asChild size="lg">
              <Link to="/deposit">
                <ArrowDownToLine />
                Deposit
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/withdraw">
                <ArrowUpFromLine />
                Withdraw
              </Link>
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          <section className="panel p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">Account details</h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-success/12 px-2.5 py-1 text-xs font-semibold text-success">
                <ShieldCheck className="size-3.5" />
                Active
              </span>
            </div>
            {loading ? (
              <div className="mt-5 space-y-4">
                {[0, 1, 2, 3, 4, 5].map((row) => (
                  <div key={row} className="flex justify-between">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-4 w-36" />
                  </div>
                ))}
              </div>
            ) : (
              <dl className="mt-3 divide-y divide-border">
                {details.map((detail) => (
                  <div key={detail.label} className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-sm text-muted-foreground">{detail.label}</dt>
                    <dd className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
                      <span className="tabular truncate">{detail.value}</span>
                      {detail.copy && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Copy ${detail.label.toLowerCase()}`}
                          onClick={() => void copy(detail.label, detail.copy)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <Copy />
                        </Button>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <section className="grid gap-3 sm:grid-cols-3">
            {[
              { label: "Total deposits", value: formatMoney(summary.totalDeposits), tone: "text-success" },
              { label: "Total withdrawals", value: formatMoney(summary.totalWithdrawals), tone: "" },
              { label: "Transactions", value: String(summary.count), tone: "" },
            ].map((stat) => (
              <div key={stat.label} className="panel p-4">
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                {loading ? (
                  <Skeleton className="mt-2 h-6 w-24" />
                ) : (
                  <p className={`tabular mt-1 truncate text-lg font-bold ${stat.tone}`}>
                    {stat.value}
                  </p>
                )}
              </div>
            ))}
          </section>
        </div>
      </div>
    </>
  );
}
