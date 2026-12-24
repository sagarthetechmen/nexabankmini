import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { AuthShell } from "@/components/bank/auth-shell";
import { useBank } from "@/components/bank/bank-provider";
import { FormField } from "@/components/bank/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { forgotPasswordSchema, type ForgotPasswordValues } from "@/lib/bank/schemas";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset your password · NEXBANK" },
      { name: "description", content: "Request a link to reset your NEXBANK password." },
      { property: "og:title", content: "Reset your password · NEXBANK" },
      { property: "og:description", content: "Request a link to reset your NEXBANK password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { requestPasswordReset } = useBank();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordValues) {
    try {
      await requestPasswordReset(values.email);
      setSentTo(values.email.trim());
    } catch (cause) {
      setError("email", {
        message: cause instanceof Error ? cause.message : "We couldn't send the reset link.",
      });
    }
  }

  const backLink = (
    <Link
      to="/"
      className="inline-flex items-center gap-1.5 font-semibold text-primary-glow hover:underline"
    >
      <ArrowLeft className="size-3.5" />
      Back to sign in
    </Link>
  );

  return (
    <AuthShell
      title={sentTo ? "Check your inbox" : "Forgot your password?"}
      subtitle={
        sentTo
          ? "Follow the link in the email to choose a new password."
          : "Enter your email and we'll send you a link to reset it."
      }
      footer={backLink}
    >
      {sentTo ? (
        <div className="panel flex items-start gap-4 p-5">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-success/15 text-success">
            <MailCheck className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Reset link requested</p>
            <p className="mt-1 text-sm break-words text-muted-foreground">
              If an account exists for {sentTo}, a reset link will arrive shortly.
            </p>
            <button
              type="button"
              onClick={() => setSentTo(null)}
              className="mt-3 text-sm font-semibold text-primary-glow hover:underline"
            >
              Use a different email
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <FormField id="email" label="Email" error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={errors.email ? true : undefined}
              {...register("email")}
            />
          </FormField>
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" /> : null}
            {isSubmitting ? "Sending…" : "Send reset link"}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
