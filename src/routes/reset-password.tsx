import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AuthShell } from "@/components/bank/auth-shell";
import { useBank } from "@/components/bank/bank-provider";
import { FormField } from "@/components/bank/form-field";
import { PasswordInput } from "@/components/bank/password-input";
import { Button } from "@/components/ui/button";
import { resetPasswordSchema, type ResetPasswordValues } from "@/lib/bank/schemas";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password · NEXBANK" },
      { name: "description", content: "Set a new password for your NEXBANK account." },
      { property: "og:title", content: "Choose a new password · NEXBANK" },
      { property: "og:description", content: "Set a new password for your NEXBANK account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { status, updatePassword } = useBank();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  async function onSubmit(values: ResetPasswordValues) {
    try {
      await updatePassword(values.password);
      toast.success("Password updated", { description: "You're signed in with your new password." });
      void navigate({ to: "/dashboard", replace: true });
    } catch (cause) {
      setError("password", {
        message: cause instanceof Error ? cause.message : "We couldn't update your password.",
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

  if (status === "loading") {
    return (
      <AuthShell title="Choose a new password" subtitle="Checking your reset link…" footer={backLink}>
        <div className="flex justify-center py-6 text-muted-foreground">
          <Loader2 className="size-5 animate-spin" />
        </div>
      </AuthShell>
    );
  }

  if (status === "signedOut") {
    return (
      <AuthShell
        title="This link has expired"
        subtitle="Reset links work once and only for a short time. Request a new one to continue."
        footer={backLink}
      >
        <Button asChild size="lg" className="w-full">
          <Link to="/forgot-password">Request a new link</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Pick a password you don't use anywhere else."
      footer={backLink}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <FormField
          id="password"
          label="New password"
          error={errors.password?.message}
          hint="At least 8 characters, with a letter and a number."
        >
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder="Create a password"
            aria-invalid={errors.password ? true : undefined}
            {...register("password")}
          />
        </FormField>
        <FormField
          id="confirmPassword"
          label="Confirm new password"
          error={errors.confirmPassword?.message}
        >
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            aria-invalid={errors.confirmPassword ? true : undefined}
            {...register("confirmPassword")}
          />
        </FormField>
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="animate-spin" /> : null}
          {isSubmitting ? "Saving…" : "Save new password"}
        </Button>
      </form>
    </AuthShell>
  );
}
