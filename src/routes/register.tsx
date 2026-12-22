import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AuthShell } from "@/components/bank/auth-shell";
import { useBank } from "@/components/bank/bank-provider";
import { FormField } from "@/components/bank/form-field";
import { PasswordInput } from "@/components/bank/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registerSchema, type RegisterValues } from "@/lib/bank/schemas";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Open an account · NEXBANK" },
      {
        name: "description",
        content: "Create your NEXBANK account in a minute and start banking online.",
      },
      { property: "og:title", content: "Open an account · NEXBANK" },
      {
        property: "og:description",
        content: "Create your NEXBANK account in a minute and start banking online.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const { user, signUp } = useBank();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", password: "", confirmPassword: "" },
  });

  useEffect(() => {
    if (user) void navigate({ to: "/dashboard", replace: true });
  }, [user, navigate]);

  async function onSubmit(values: RegisterValues) {
    try {
      await signUp(values);
      toast.success("Account created", { description: "Welcome to NEXBANK." });
    } catch {
      toast.error("Couldn't create your account", { description: "Please try again." });
    }
  }

  return (
    <AuthShell
      title="Open your account"
      subtitle="It takes less than a minute to get started."
      note="Preview mode: new accounts start empty and last until you close or refresh this page."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/" className="font-semibold text-primary-glow hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <FormField id="fullName" label="Full name" error={errors.fullName?.message}>
          <Input
            id="fullName"
            autoComplete="name"
            placeholder="Your full name"
            aria-invalid={errors.fullName ? true : undefined}
            {...register("fullName")}
          />
        </FormField>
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
        <FormField
          id="password"
          label="Password"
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
          label="Confirm password"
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
          {isSubmitting ? "Creating account…" : "Create account"}
          {!isSubmitting && <ArrowRight />}
        </Button>
      </form>
    </AuthShell>
  );
}
