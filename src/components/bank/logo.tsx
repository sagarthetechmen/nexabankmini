import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-primary shadow-glow",
        className,
      )}
    >
      <svg viewBox="0 0 64 64" className="size-[62%]" aria-hidden="true">
        <path
          d="M18 47V17l28 30V17"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-primary-foreground"
        />
      </svg>
    </span>
  );
}

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      {!compact && (
        <span className="text-[1.05rem] font-extrabold tracking-[0.14em] text-foreground">
          NEX<span className="text-primary-glow">BANK</span>
        </span>
      )}
    </span>
  );
}
