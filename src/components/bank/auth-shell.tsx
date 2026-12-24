import { Info, LineChart, ShieldCheck, Zap } from "lucide-react";
import type { ReactNode } from "react";

import { formatMoney } from "@/lib/bank/format";

import { Logo } from "./logo";

const POINTS = [
  {
    icon: Zap,
    title: "Instant deposits and withdrawals",
    text: "Move money in seconds, any time.",
  },
  { icon: LineChart, title: "Clear view of your money", text: "Monthly activity at a glance." },
  { icon: ShieldCheck, title: "Built to keep you safe", text: "Every action is confirmed by you." },
];

export function AuthShell({
  title,
  subtitle,
  note,
  footer,
  children,
}: {
  title: string;
  subtitle: string;
  /** Optional small notice under the form. */
  note?: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden border-r border-border bg-card lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div className="pointer-events-none absolute inset-0 bg-app-glow" />
        <div className="pointer-events-none absolute -top-40 -right-40 size-[32rem] rounded-full bg-primary/20 blur-3xl" />
        <Logo className="relative" />

        <div className="relative max-w-lg">
          <h2 className="text-4xl leading-[1.1] font-extrabold tracking-tight xl:text-5xl">
            Banking that keeps up <span className="text-primary-glow">with you.</span>
          </h2>
          <p className="mt-4 max-w-md text-base text-muted-foreground">
            Deposit, withdraw and track every rupee from one calm, secure place.
          </p>

          <div className="mt-10 max-w-sm rounded-3xl bg-gradient-primary p-6 text-primary-foreground shadow-glow">
            <div className="flex items-center justify-between text-xs font-medium tracking-wider uppercase opacity-80">
              <span>Available balance</span>
              <span>Savings</span>
            </div>
            <p className="tabular mt-3 text-3xl font-bold">{formatMoney(245800)}</p>
            <div className="mt-8 flex items-end justify-between">
              <span className="tabular text-sm tracking-[0.2em] opacity-90">•••• •••• 3317</span>
              <span className="text-sm font-extrabold tracking-[0.14em]">NEXBANK</span>
            </div>
          </div>

          <ul className="mt-10 space-y-5">
            {POINTS.map((point) => (
              <li key={point.title} className="flex items-start gap-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-background/50 text-primary-glow">
                  <point.icon className="size-[1.1rem]" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{point.title}</span>
                  <span className="block text-sm text-muted-foreground">{point.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-muted-foreground">
          NEXBANK · Mini Bank Management System
        </p>
      </aside>

      <main className="relative flex flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="pointer-events-none absolute inset-0 bg-app-glow lg:hidden" />
        <div className="relative w-full max-w-md">
          <Logo className="mb-10 lg:hidden" />
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>

          <div className="mt-8">{children}</div>

          {footer && <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>}

          {note && (
            <p className="mt-8 flex items-start gap-2.5 rounded-xl border border-border bg-card/60 px-3.5 py-3 text-xs text-muted-foreground">
              <Info className="mt-px size-3.5 shrink-0 text-primary-glow" />
              <span>{note}</span>
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
