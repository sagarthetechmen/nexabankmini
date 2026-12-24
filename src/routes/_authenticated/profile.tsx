import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Loader2, Mail, MapPin, Phone } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { useBank } from "@/components/bank/bank-provider";
import { FormField } from "@/components/bank/form-field";
import { PageHeader } from "@/components/bank/page-header";
import { PinForm } from "@/components/bank/pin-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMonthYear, initials } from "@/lib/bank/format";
import { profileSchema, type ProfileValues } from "@/lib/bank/schemas";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Profile · NEXBANK" },
      { name: "description", content: "View and update your NEXBANK personal details." },
      { property: "og:title", content: "Profile · NEXBANK" },
      { property: "og:description", content: "View and update your NEXBANK personal details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user, hasPin, updateProfile } = useBank();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName ?? "",
      phone: user?.phone ?? "",
      city: user?.city ?? "",
    },
  });

  if (!user) return null;

  async function onSubmit(values: ProfileValues) {
    try {
      await updateProfile(values);
      reset(values);
      toast.success("Profile updated", { description: "Your details have been saved." });
    } catch (cause) {
      toast.error("Couldn't save your profile", {
        description: cause instanceof Error ? cause.message : "Please try again.",
      });
    }
  }

  const facts = [
    { icon: Mail, label: "Email", value: user.email },
    { icon: Phone, label: "Phone", value: user.phone || "Not added" },
    { icon: MapPin, label: "City", value: user.city || "Not added" },
    { icon: CalendarDays, label: "Customer since", value: formatMonthYear(user.joinedAt) },
  ];

  return (
    <>
      <PageHeader title="Profile" description="Your personal details." />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <section className="panel overflow-hidden">
          <div className="h-24 bg-gradient-primary" />
          <div className="px-5 pb-6 sm:px-6">
            <span className="-mt-10 grid size-20 place-items-center rounded-2xl border-4 border-card bg-surface text-2xl font-extrabold text-primary-glow">
              {initials(user.fullName)}
            </span>
            <h2 className="mt-3 truncate text-lg font-bold">{user.fullName}</h2>
            <p className="text-sm text-muted-foreground">NEXBANK customer</p>

            <ul className="mt-5 space-y-4">
              {facts.map((fact) => (
                <li key={fact.label} className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-background/50 text-muted-foreground">
                    <fact.icon className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs text-muted-foreground">{fact.label}</span>
                    <span className="block truncate text-sm font-medium">{fact.value}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="space-y-6">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="panel space-y-5 p-5 sm:p-7">
            <div>
              <h2 className="text-base font-semibold">Personal information</h2>
              <p className="text-sm text-muted-foreground">
                Keep your details up to date so we can reach you.
              </p>
            </div>

            <FormField id="fullName" label="Full name" error={errors.fullName?.message}>
              <Input
                id="fullName"
                autoComplete="name"
                aria-invalid={errors.fullName ? true : undefined}
                {...register("fullName")}
              />
            </FormField>

            <FormField
              id="email"
              label="Email"
              hint="Your email is used to sign in and can't be changed here."
            >
              <Input id="email" type="email" value={user.email} readOnly disabled />
            </FormField>

            <div className="grid gap-5 sm:grid-cols-2">
              <FormField id="phone" label="Phone" error={errors.phone?.message}>
                <Input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+91 98765 43210"
                  aria-invalid={errors.phone ? true : undefined}
                  {...register("phone")}
                />
              </FormField>
              <FormField id="city" label="City" error={errors.city?.message}>
                <Input
                  id="city"
                  autoComplete="address-level2"
                  placeholder="Bengaluru"
                  aria-invalid={errors.city ? true : undefined}
                  {...register("city")}
                />
              </FormField>
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-1">
              <Button
                type="button"
                variant="outline"
                disabled={!isDirty || isSubmitting}
                onClick={() => reset()}
              >
                Discard changes
              </Button>
              <Button type="submit" disabled={!isDirty || isSubmitting}>
                {isSubmitting && <Loader2 className="animate-spin" />}
                {isSubmitting ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </form>

          <section className="panel space-y-5 p-5 sm:p-7">
            <div>
              <h2 className="text-base font-semibold">Transaction PIN</h2>
              <p className="text-sm text-muted-foreground">
                {hasPin
                  ? "Your 4-digit PIN confirms every deposit and withdrawal. Enter your current PIN to change it."
                  : "Create a 4-digit PIN. You'll enter it to confirm every deposit and withdrawal."}
              </p>
            </div>
            <PinForm idPrefix="profile-pin" />
          </section>
        </div>
      </div>
    </>
  );
}
