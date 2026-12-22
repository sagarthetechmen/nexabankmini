import { createFileRoute } from "@tanstack/react-router";

import { MoneyForm } from "@/components/bank/money-form";

export const Route = createFileRoute("/_authenticated/deposit")({
  head: () => ({
    meta: [
      { title: "Deposit money · NEXBANK" },
      { name: "description", content: "Add funds to your NEXBANK account." },
      { property: "og:title", content: "Deposit money · NEXBANK" },
      { property: "og:description", content: "Add funds to your NEXBANK account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DepositPage,
});

function DepositPage() {
  return <MoneyForm kind="deposit" />;
}
