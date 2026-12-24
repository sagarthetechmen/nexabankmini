import { forwardRef, type ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** A masked box for the 4-digit transaction PIN. Digits only. */
export const PinInput = forwardRef<
  HTMLInputElement,
  Omit<ComponentProps<"input">, "type" | "value" | "onChange"> & {
    value: string;
    onValueChange: (value: string) => void;
  }
>(({ className, value, onValueChange, ...props }, ref) => (
  <Input
    ref={ref}
    type="password"
    inputMode="numeric"
    autoComplete="off"
    maxLength={4}
    placeholder="••••"
    value={value}
    onChange={(event) => onValueChange(event.target.value.replace(/\D/g, "").slice(0, 4))}
    className={cn("tabular h-12 text-center text-xl font-bold tracking-[0.5em]", className)}
    {...props}
  />
));
PinInput.displayName = "PinInput";
