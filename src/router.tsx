import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { Wallet } from "lucide-react";

const router = createRouter({
  routeTree,
  basepath: "/wealthflow-insights",
  // ...keep your existing options here
});

function DefaultPending() {
  return (
    <div className="flex items-center justify-center py-20" aria-live="polite">
      <div className="flex flex-col items-center gap-4">
        {/* Branded animated loader */}
        <div className="relative w-14 h-14">
          {/* Rotating ring */}
          <div className="absolute inset-0 rounded-2xl border-2 border-muted/40 border-t-amber-500 animate-spin" />
          {/* Pulsing brand icon */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="p-2 rounded-xl bg-amber-500/10 animate-[pulse_1.4s_ease-in-out_infinite]">
              <Wallet className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
        </div>
        {/* Shimmer label */}
        <div className="relative overflow-hidden">
          <span className="text-xs font-semibold text-foreground/80 tracking-wide">
            Loading dashboard
          </span>
          <span className="absolute inset-0 -translate-x-full animate-[shimmer_1.6s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-amber-500/20 to-transparent" />
        </div>
        {/* Animated dots */}
        <div className="flex items-center gap-1">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-amber-500/70 animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    defaultPendingMs: 200,
    defaultPendingMinMs: 250,
    defaultPendingComponent: DefaultPending,
  });

  return router;
};
