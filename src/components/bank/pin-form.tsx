import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { validatePin } from "@/lib/bank/logic";

import { useBank } from "./bank-provider";
import { FormField } from "./form-field";
import { PinInput } from "./pin-input";

/** Creates the transaction PIN, or changes it once the current PIN is confirmed. */
export function PinForm({ idPrefix, onDone }: { idPrefix: string; onDone?: () => void }) {
  const { hasPin, setPin } = useBank();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [saving, setSaving] = useState(false);

  const changing = hasPin === true;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    const problems: typeof errors = {};
    if (changing) {
      const problem = validatePin(current);
      if (problem) problems.current = "Enter your current 4-digit PIN.";
    }
    const nextProblem = validatePin(next);
    if (nextProblem) problems.next = nextProblem;
    else if (changing && next === current)
      problems.next = "Choose a PIN different from your current one.";
    if (!nextProblem && confirm !== next) problems.confirm = "PINs do not match.";
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;

    setSaving(true);
    try {
      await (changing ? setPin(next, current) : setPin(next));
      setCurrent("");
      setNext("");
      setConfirm("");
      toast.success(changing ? "PIN changed" : "PIN created", {
        description: "Use it to confirm deposits and withdrawals.",
      });
      onDone?.();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Something went wrong.";
      setErrors(changing ? { current: message } : { next: message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {changing && (
        <FormField id={`${idPrefix}-current`} label="Current PIN" error={errors.current}>
          <PinInput
            id={`${idPrefix}-current`}
            value={current}
            onValueChange={setCurrent}
            aria-invalid={errors.current ? true : undefined}
          />
        </FormField>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id={`${idPrefix}-new`} label="New PIN" error={errors.next}>
          <PinInput
            id={`${idPrefix}-new`}
            value={next}
            onValueChange={setNext}
            aria-invalid={errors.next ? true : undefined}
          />
        </FormField>
        <FormField id={`${idPrefix}-confirm`} label="Confirm new PIN" error={errors.confirm}>
          <PinInput
            id={`${idPrefix}-confirm`}
            value={confirm}
            onValueChange={setConfirm}
            aria-invalid={errors.confirm ? true : undefined}
          />
        </FormField>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={saving || hasPin === null}>
          {saving && <Loader2 className="animate-spin" />}
          {saving ? "Saving…" : changing ? "Change PIN" : "Create PIN"}
        </Button>
      </div>
    </form>
  );
}
