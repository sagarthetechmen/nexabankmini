import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  ArrowUpRight,
  BarChart3,
  Eye,
  EyeOff,
  ReceiptText,
  WalletCards,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { useBank } from "@/components/bank/bank-provider";
import { EmptyState } from "@/components/bank/empty-state";
import { TransactionRow } from "@/components/bank/transaction-bits";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatAccountNumber,
  formatCompactMoney,
  formatLongDate,
  formatMoney,
  maskAccountNumber,
} from "@/lib/bank/format";
import { monthlySeries, summarize } from "@/lib/bank/logic";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard · NEXBANK" },
      { name: "description", content: "Your NEXBANK balance, activity and recent transactions." },
      { property: "og:title", content: "Dashboard · NEXBANK" },
      {
        property: "og:description",
        content: "Your NEXBANK balance, activity and recent transactions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

const QUICK_ACTIONS = [
  { title: "Deposit money", text: "Add funds", to: "/deposit", icon: ArrowDownToLine },
  { title: "Withdraw money", text: "Take funds out", to: "/withdraw", icon: ArrowUpFromLine },
  { title: "View transactions", text: "Full history", to: "/transactions", icon: ReceiptText },
  { title: "Account details", text: "Number and branch", to: "/account", icon: WalletCards },
] as const;

const chartConfig = {
  deposits: { label: "Deposits", color: "var(--chart-2)" },
  withdrawals: { label: "Withdrawals", color: "var(--chart-1)" },
} satisfies ChartConfig;

function greeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function DashboardPage() {
  const { user, account, transactions, isLoading } = useBank();
  const [hidden, setHidden] = useState(false);
  const now = useMemo(() => new Date(), []);

  const summary = useMemo(() => summarize(transactions), [transactions]);
  const series = useMemo(() => monthlySeries(transactions, now, 6), [transactions, now]);
  const thisMonth = series[series.length - 1];
  const netThisMonth = thisMonth ? thisMonth.deposits - thisMonth.withdrawals : 0;
  const recent = transactions.slice(0, 5);
  const loading = isLoading || !account;
  const firstName = user?.fullName.split(" ")[0] ?? "there";
  const mask = (value: string) => (hidden ? "••••••" : value);
  const completed = summary.depositCount + summary.withdrawalCount;
  const depositShare = completed ? Math.round((summary.depositCount / completed) * 100) : 0;

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{formatLongDate(now)}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            {greeting(now.getHours())}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Here's an overview of your account today.
          </p>
        </div>
        <Button asChild>
          <Link to="/deposit">
            <ArrowDownToLine />
            Deposit money
          </Link>
        </Button>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="relative flex flex-col overflow-hidden rounded-3xl bg-gradient-primary p-6 text-primary-foreground shadow-glow sm:p-7">
          <div className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-primary-foreground/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-28 -left-10 size-64 rounded-full bg-background/20 blur-2xl" />
          <div className="relative flex flex-1 flex-col">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold tracking-[0.14em] uppercase opacity-85">
                Available balance
              </p>
              <button
                type="button"
                onClick={() => setHidden((value) => !value)}
                aria-pressed={hidden}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-primary-foreground/25 focus-visible:ring-3 focus-visible:ring-primary-foreground/40 focus-visible:outline-hidden"
              >
                {hidden ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                {hidden ? "Show balance" : "Hide balance"}
              </button>
            </div>

            {loading ? (
              <Skeleton className="mt-4 h-11 w-56 bg-primary-foreground/20" />
            ) : (
              <p
                className="tabular mt-3 text-4xl font-extrabold tracking-tight sm:text-[2.75rem]"
                data-testid="balance"
              >
                {mask(formatMoney(account.balance))}
              </p>
            )}

            <div className="tabular mt-2 text-sm opacity-90">
              {loading ? (
                <Skeleton className="h-4 w-44 bg-primary-foreground/20" />
              ) : (
                <>
                  Account{" "}
                  {hidden ? maskAccountNumber(account.number) : formatAccountNumber(account.number)}{" "}
                  · {account.type}
                </>
              )}
            </div>

            <div className="mt-auto grid gap-3 pt-7 sm:grid-cols-2">
              {[
                { label: "Total deposits", value: summary.totalDeposits, icon: ArrowDownLeft },
                { label: "Total withdrawals", value: summary.totalWithdrawals, icon: ArrowUpRight },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-3 rounded-2xl bg-background/20 p-3.5 backdrop-blur-sm"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-foreground/15">
                    <item.icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs opacity-85">{item.label}</p>
                    {loading ? (
                      <Skeleton className="mt-1 h-5 w-24 bg-primary-foreground/20" />
                    ) : (
                      <p className="tabular truncate text-base font-bold">
                        {mask(formatMoney(item.value))}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="panel p-5 sm:p-6">
          <h2 className="text-base font-semibold">Quick actions</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {QUICK_ACTIONS.map((action) => (
              <Link
                key={action.to}
                to={action.to}
                className="group rounded-2xl border border-border bg-background/40 p-4 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/10 focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-hidden"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-primary/15 text-primary-glow transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <action.icon className="size-[1.1rem]" />
                </span>
                <span className="mt-3 block text-sm font-semibold">{action.title}</span>
                <span className="block text-xs text-muted-foreground">{action.text}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="panel p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">Deposits vs withdrawals</h2>
              <p className="text-sm text-muted-foreground">Last 6 months</p>
            </div>
          </div>
          {loading ? (
            <Skeleton className="mt-5 h-64 w-full rounded-2xl" />
          ) : transactions.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No activity yet"
              description="Your monthly deposits and withdrawals will appear here."
            />
          ) : (
            <ChartContainer config={chartConfig} className="mt-5 aspect-auto h-64 w-full min-w-0">
              <BarChart data={series} barGap={6} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} strokeDasharray="4 4" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={10} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={56}
                  tickFormatter={(value: number) => formatCompactMoney(value)}
                />
                <ChartTooltip
                  cursor={{ fill: "var(--accent)", opacity: 0.4 }}
                  content={
                    <ChartTooltipContent
                      formatter={(value, name) => (
                        <span className="flex w-full items-center justify-between gap-6">
                          <span className="text-muted-foreground capitalize">{String(name)}</span>
                          <span className="tabular font-semibold">
                            {formatMoney(Number(value))}
                          </span>
                        </span>
                      )}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="deposits" fill="var(--color-deposits)" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="withdrawals" fill="var(--color-withdrawals)" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ChartContainer>
          )}
        </section>

        <section className="panel flex flex-col p-5 sm:p-6">
          <h2 className="text-base font-semibold">Financial activity</h2>
          <p className="text-sm text-muted-foreground">All time</p>

          {loading ? (
            <div className="mt-5 space-y-4">
              <Skeleton className="h-12 w-28" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-16 w-full rounded-2xl" />
            </div>
          ) : (
            <>
              <div className="mt-5">
                <p className="tabular text-4xl font-extrabold tracking-tight" data-testid="tx-count">
                  {summary.count}
                </p>
                <p className="text-sm text-muted-foreground">Total transactions</p>
              </div>

              <div className="mt-5">
                <div className="flex h-2 overflow-hidden rounded-full bg-surface">
                  <div
                    className="rounded-full bg-success transition-all"
                    style={{ width: `${depositShare}%` }}
                  />
                  <div
                    className="ml-0.5 flex-1 rounded-full bg-primary transition-all"
                    style={{ opacity: completed ? 1 : 0 }}
                  />
                </div>
                <div className="mt-3 flex justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-success" />
                    <span className="text-muted-foreground">Deposits</span>
                    <span className="tabular font-semibold">{summary.depositCount}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-primary" />
                    <span className="text-muted-foreground">Withdrawals</span>
                    <span className="tabular font-semibold">{summary.withdrawalCount}</span>
                  </span>
                </div>
              </div>

              <div className="mt-auto pt-5">
                <div className="rounded-2xl border border-border bg-background/40 p-4">
                  <p className="text-xs text-muted-foreground">Net flow this month</p>
                  <p
                    className={`tabular mt-1 text-xl font-bold ${netThisMonth >= 0 ? "text-success" : "text-foreground"}`}
                  >
                    {netThisMonth >= 0 ? "+" : "−"}
                    {formatMoney(Math.abs(netThisMonth))}
                  </p>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      <section className="panel p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Recent transactions</h2>
            <p className="text-sm text-muted-foreground">Your latest five</p>
          </div>
          <Button asChild variant="ghost" size="sm" className="text-primary-glow">
            <Link to="/transactions">
              View all
              <ArrowRight />
            </Link>
          </Button>
        </div>

        {loading ? (
          <div className="mt-4 space-y-4">
            {[0, 1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-28" />
                </div>
                <Skeleton className="h-5 w-24" />
              </div>
            ))}
          </div>
        ) : recent.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No transactions yet"
            description="Make your first deposit to get your account moving."
            action={
              <Button asChild>
                <Link to="/deposit">Make a deposit</Link>
              </Button>
            }
          />
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {recent.map((transaction) => (
              <TransactionRow key={transaction.id} transaction={transaction} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
