import * as React from "react";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface HintCardProps {
  /** Rich explanation shown on hover: the month, formula, or source of the number. */
  hint: React.ReactNode;
  /** Optional short label rendered as a small info chip in the card corner. */
  showChip?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Wraps any card/box so that hovering (or long-pressing on touch) reveals a
 * tooltip explaining where the number comes from — the month, the formula,
 * or the underlying data source.
 */
export function HintCard({ hint, showChip = true, className, children }: HintCardProps) {
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={cn("relative group/hint", className)}>
            {showChip && (
              <span className="absolute top-3 right-3 z-10 opacity-0 group-hover/hint:opacity-100 transition-opacity">
                <Info className="w-3.5 h-3.5 text-muted-foreground/70" />
              </span>
            )}
            {children}
          </div>
        </TooltipTrigger>
        <TooltipContent
          side="bottom"
          align="center"
          className="max-w-[260px] text-left leading-relaxed font-normal shadow-lg border border-border bg-popover text-popover-foreground"
        >
          {hint}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/** Convenience helper to format a "logic" line inside a hint. */
export function HintLine({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold text-foreground text-right">{value}</span>
    </div>
  );
}
