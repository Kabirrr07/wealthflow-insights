import { createFileRoute } from "@tanstack/react-router";
import { ExpensesPage } from "@/components/ExpensesPage";
import { emojiFavicon } from "@/lib/emoji-favicon";

export const Route = createFileRoute("/expenses")({
  head: () => ({
    meta: [
      { title: "Expenses — IncomeTracker Pro" },
      {
        name: "description",
        content:
          "Track recurring expenses, see remaining salary after spending, and monthly savings insights.",
      },
      { property: "og:title", content: "Expenses — IncomeTracker Pro" },
      {
        property: "og:description",
        content: "Recurring expense tracking with salary-remaining and savings insights.",
      },
    ],
    links: [...emojiFavicon("🧾")],
  }),
  component: ExpensesPage,
});
