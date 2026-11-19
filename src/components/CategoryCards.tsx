interface CategoryCardsProps {
  categoryBreakdownData: { name: string; value: number; color: string }[];
  totalAmount: number;
  formatAmount: (n: number) => string;
  isIncome: boolean;
  onCardClick: (name: string) => void;
}

export function CategoryCards({
  categoryBreakdownData,
  totalAmount,
  formatAmount,
  isIncome,
  onCardClick,
}: CategoryCardsProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-foreground tracking-tight">
        {isIncome ? "Income" : "Debt"} by Category
      </h3>
      {categoryBreakdownData.length === 0 ? (
        <div className="p-8 text-center text-muted-foreground bg-muted/20 rounded-2xl border border-dashed border-border">
          No data for this period.
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {categoryBreakdownData.map((item) => {
            const pct = totalAmount > 0 ? (item.value / totalAmount) * 100 : 0;
            return (
              <button
                key={item.name}
                onClick={() => onCardClick(item.name)}
                className="text-left p-5 rounded-2xl border border-border bg-card shadow-xs hover:border-border/80 hover:shadow-md transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-sm font-semibold text-foreground">{item.name}</span>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                    {pct.toFixed(1)}%
                  </span>
                </div>
                <p className="text-xl font-bold text-foreground tracking-tight">
                  {formatAmount(item.value)}
                </p>
                <div className="w-full bg-muted h-1.5 rounded-full mt-3 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: item.color }}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground mt-2">Tap to view entries →</p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
