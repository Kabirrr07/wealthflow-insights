import { createFileRoute } from "@tanstack/react-router";
import { EMIPage } from "@/components/EMIPage";
import { emojiFavicon } from "@/lib/emoji-favicon";

export const Route = createFileRoute("/emis")({
  head: () => ({
    meta: [
      { title: "EMI Tracker — IncomeTracker Pro" },
      {
        name: "description",
        content:
          "Track recurring EMIs with interest rate, tenure, paid vs owed, and the impact on your monthly salary.",
      },
      { property: "og:title", content: "EMI Tracker — IncomeTracker Pro" },
      {
        property: "og:description",
        content: "Recurring EMI tracking with salary impact insights.",
      },
    ],
    links: [...emojiFavicon("📅")],
  }),
  component: EMIPage,
});
