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
import { loginSchema, type LoginValues } from "@/lib/bank/schemas";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sign in · NEXBANK" },
      {
        name: "description",
        content: "Sign in to NEXBANK to check your balance, deposit, withdraw and review transactions.",
      },
      { property: "og:title", content: "Sign in · NEXBANK" },
      {
        property: "og:description",
        content: "Sign in to NEXBANK to check your balance, deposit, withdraw and review transactions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { user, signIn } = useBank();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (user) void navigate({ to: "/dashboard", replace: true });
  }, [user, navigate]);

  async function onSubmit(values: LoginValues) {
    try {
      await signIn(values.email, values.password);
      toast.success("Welcome back", { description: "You're signed in to NEXBANK." });
    } catch {
      toast.error("Couldn't sign you in", { description: "Check your details and try again." });
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to manage your NEXBANK account."
      note="Preview mode: any email and a password of 6 or more characters signs you in to a sample account."
      footer={
        <>
          New to NEXBANK?{" "}
          <Link to="/register" className="font-semibold text-primary-glow hover:underline">
            Open an account
          </Link>
        </>
      }
    >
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
        <FormField
          id="password"
          label="Password"
          error={errors.password?.message}
          aside={
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-primary-glow hover:underline"
            >
              Forgot password?
            </Link>
          }
        >
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            aria-invalid={errors.password ? true : undefined}
            {...register("password")}
          />
        </FormField>
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="animate-spin" /> : null}
          {isSubmitting ? "Signing in…" : "Sign in"}
          {!isSubmitting && <ArrowRight />}
        </Button>
      </form>
    </AuthShell>
  );
}
