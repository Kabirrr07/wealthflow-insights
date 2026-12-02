import { createFileRoute } from "@tanstack/react-router";
import { WealthPage } from "@/components/WealthPage";
import { emojiFavicon } from "@/lib/emoji-favicon";

export const Route = createFileRoute("/wealth")({
  head: () => ({
    meta: [
      { title: "Wealth — IncomeTracker Pro" },
      {
        name: "description",
        content:
          "Track all your assets and net worth across categories — cash, real estate, gold, vehicles and more.",
      },
      { property: "og:title", content: "Wealth — IncomeTracker Pro" },
      {
        property: "og:description",
        content: "Build a complete picture of your net worth across asset categories.",
      },
    ],
    links: [...emojiFavicon("🏦")],
  }),
  component: WealthPage,
});
