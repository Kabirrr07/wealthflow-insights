import { createFileRoute } from "@tanstack/react-router";
import { InvestmentsPage } from "@/components/InvestmentsPage";
import { emojiFavicon } from "@/lib/emoji-favicon";

export const Route = createFileRoute("/investments")({
  head: () => ({
    meta: [
      { title: "Investments Portfolio — IncomeTracker Pro" },
      {
        name: "description",
        content:
          "Track your investment portfolio: total invested, current value, gains, returns and contributions across asset classes.",
      },
      { property: "og:title", content: "Investments Portfolio — IncomeTracker Pro" },
      {
        property: "og:description",
        content: "Monitor your investment portfolio performance and contributions.",
      },
    ],
    links: [...emojiFavicon("📈")],
  }),
  component: InvestmentsPage,
});
