import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

interface FlowToggleProps {
  flowFilter: "all" | "in" | "out";
  setFlowFilter: (f: "all" | "in" | "out") => void;
  allCount: number;
  inAmount: number;
  outAmount: number;
  formatAmount: (n: number) => string;
}

export function FlowToggle({
  flowFilter,
  setFlowFilter,
  allCount,
  inAmount,
  outAmount,
  formatAmount,
}: FlowToggleProps) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <button
        type="button"
        onClick={() => setFlowFilter("all")}
        className={`p-3 rounded-xl border text-left transition-all ${
          flowFilter === "all"
            ? "bg-foreground text-background border-foreground shadow-sm"
            : "bg-card border-border text-muted-foreground hover:bg-muted/60"
        }`}
      >
        <span className="block text-[10px] font-bold uppercase tracking-wider">All Flows</span>
        <span className="block text-sm font-extrabold mt-0.5">{allCount} tx</span>
      </button>
      <button
        type="button"
        onClick={() => setFlowFilter("in")}
        className={`p-3 rounded-xl border text-left transition-all ${
          flowFilter === "in"
            ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
            : "bg-card border-border hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
        }`}
      >
        <span
          className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${
            flowFilter === "in" ? "text-white/80" : "text-emerald-600 dark:text-emerald-400"
          }`}
        >
          <ArrowDownLeft className="w-3 h-3" /> Received
        </span>
        <span
          className={`block text-sm font-extrabold mt-0.5 truncate ${
            flowFilter === "in" ? "text-white" : "text-foreground"
          }`}
        >
          {formatAmount(inAmount)}
        </span>
      </button>
      <button
        type="button"
        onClick={() => setFlowFilter("out")}
        className={`p-3 rounded-xl border text-left transition-all ${
          flowFilter === "out"
            ? "bg-blue-600 text-white border-blue-600 shadow-sm"
            : "bg-card border-border hover:bg-blue-50 dark:hover:bg-blue-950/30"
        }`}
      >
        <span
          className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${
            flowFilter === "out" ? "text-white/80" : "text-blue-600 dark:text-blue-400"
          }`}
        >
          <ArrowUpRight className="w-3 h-3" /> Given / Lent
        </span>
        <span
          className={`block text-sm font-extrabold mt-0.5 truncate ${
            flowFilter === "out" ? "text-white" : "text-foreground"
          }`}
        >
          {formatAmount(outAmount)}
        </span>
      </button>
    </div>
  );
}
