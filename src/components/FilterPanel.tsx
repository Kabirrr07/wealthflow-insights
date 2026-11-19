import { Search, X, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type FilterState,
  type AnalyticsPeriod,
  DEFAULT_FILTERS,
  PERIODS,
  countActiveFilters,
} from "@/lib/analytics-utils";
import type { Category, Mode } from "@/lib/store";

interface FilterPanelProps {
  filters: FilterState;
  setFilters: (f: FilterState) => void;
  period: AnalyticsPeriod;
  setPeriod: (p: AnalyticsPeriod) => void;
  showFilters: boolean;
  setShowFilters: (b: boolean) => void;
  categories: Category[];
  mode: Mode;
  currencySymbol: string;
}

export function FilterPanel({
  filters,
  setFilters,
  period,
  setPeriod,
  showFilters,
  setShowFilters,
  categories,
  mode,
  currencySymbol,
}: FilterPanelProps) {
  const isIncome = mode === "income";
  const activeFilterCount = countActiveFilters(filters);
  const update = (patch: Partial<FilterState>) => setFilters({ ...filters, ...patch });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {PERIODS.map((p) => {
          const isActive = period === p.key;
          return (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-full transition-all border whitespace-nowrap shrink-0 ${
                isActive
                  ? isIncome
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : "bg-rose-600 text-white border-rose-600 shadow-xs"
                  : "bg-card text-muted-foreground border-border hover:bg-muted/60 hover:text-foreground"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer select-none"
        >
          <Filter className={`w-4 h-4 ${isIncome ? "text-blue-600" : "text-rose-600"}`} />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white ${
                isIncome ? "bg-blue-600" : "bg-rose-600"
              }`}
            >
              {activeFilterCount}
            </span>
          )}
        </button>
        {activeFilterCount > 0 && (
          <button
            onClick={() => setFilters({ ...DEFAULT_FILTERS })}
            className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" /> Clear
          </button>
        )}
      </div>

      {showFilters && (
        <div className="p-4 rounded-xl border border-border bg-card shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 animate-in fade-in-50 duration-200">
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
              Search
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
              <Input
                placeholder="Title, client, note, tag..."
                value={filters.search}
                onChange={(e) => update({ search: e.target.value })}
                className="pl-8 h-9 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
              {isIncome ? "Flow Type" : "Debt Type"}
            </label>
            <Select value={filters.flowFilter} onValueChange={(v) => update({ flowFilter: v })}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="All Flows" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Flows</SelectItem>
                <SelectItem value="received">
                  {isIncome ? "Earned (Received)" : "Borrowed (Liabilities)"}
                </SelectItem>
                <SelectItem value="given">
                  {isIncome ? "Disbursed (Given)" : "Lent (Receivable)"}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
              Category
            </label>
            <Select
              value={filters.categoryFilter}
              onValueChange={(v) => update({ categoryFilter: v })}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories
                  .filter((c) => c.mode === mode || c.mode === "both")
                  .map((c) => (
                    <SelectItem key={c.id} value={c.name}>
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: c.color }}
                        />
                        <span>{c.name}</span>
                      </div>
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
              Sort Order
            </label>
            <Select value={filters.sortFilter} onValueChange={(v) => update({ sortFilter: v })}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="amount_desc">Amount: Highest First</SelectItem>
                <SelectItem value="amount_asc">Amount: Lowest First</SelectItem>
                <SelectItem value="date_desc">Date: Newest First</SelectItem>
                <SelectItem value="date_asc">Date: Oldest First</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
              Amount Range ({currencySymbol})
            </label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                step="any"
                placeholder="Min"
                value={filters.minAmount}
                onChange={(e) => update({ minAmount: e.target.value })}
                className="h-9 text-xs"
              />
              <span className="text-muted-foreground text-xs">to</span>
              <Input
                type="number"
                step="any"
                placeholder="Max"
                value={filters.maxAmount}
                onChange={(e) => update({ maxAmount: e.target.value })}
                className="h-9 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
              Settlement
            </label>
            <Select
              value={filters.settlementFilter}
              onValueChange={(v) => update({ settlementFilter: v })}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Records</SelectItem>
                <SelectItem value="settled">Settled Only</SelectItem>
                <SelectItem value="unsettled">Unsettled Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}
    </div>
  );
}
