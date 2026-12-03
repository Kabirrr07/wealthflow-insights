import { createFileRoute } from "@tanstack/react-router";
import { IncomeAfterEmiPage } from "@/components/IncomeAfterEmiPage";
import { emojiFavicon } from "@/lib/emoji-favicon";

export const Route = createFileRoute("/income-after-emi")({
  head: () => ({
    meta: [
      { title: "Income After EMI — IncomeTracker Pro" },
      {
        name: "description",
        content:
          "Actual income minus EMI outflow and borrowed-money payments, per month — no assumptions.",
      },
      { property: "og:title", content: "Income After EMI — IncomeTracker Pro" },
      {
        property: "og:description",
        content: "Real income vs EMI and borrowed payments over time.",
      },
    ],
    links: [...emojiFavicon("🧮")],
  }),
  component: IncomeAfterEmiPage,
});
