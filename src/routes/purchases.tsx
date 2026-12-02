import { createFileRoute } from "@tanstack/react-router";
import { PurchasesPage } from "@/components/PurchasesPage";
import { emojiFavicon } from "@/lib/emoji-favicon";

export const Route = createFileRoute("/purchases")({
  head: () => ({
    meta: [
      { title: "Purchases — IncomeTracker Pro" },
      {
        name: "description",
        content:
          "Track one-time purchases and see how much salary remains after each month's spending.",
      },
      { property: "og:title", content: "Purchases — IncomeTracker Pro" },
      {
        property: "og:description",
        content: "One-time purchase tracking with remaining-salary insights.",
      },
    ],
    links: [...emojiFavicon("🛒")],
  }),
  component: PurchasesPage,
});
