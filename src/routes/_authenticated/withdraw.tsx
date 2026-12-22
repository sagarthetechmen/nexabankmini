import { createFileRoute } from "@tanstack/react-router";

import { MoneyForm } from "@/components/bank/money-form";

export const Route = createFileRoute("/_authenticated/withdraw")({
  head: () => ({
    meta: [
      { title: "Withdraw money · NEXBANK" },
      { name: "description", content: "Take funds out of your NEXBANK account." },
      { property: "og:title", content: "Withdraw money · NEXBANK" },
      { property: "og:description", content: "Take funds out of your NEXBANK account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WithdrawPage,
});

function WithdrawPage() {
  return <MoneyForm kind="withdrawal" />;
}
