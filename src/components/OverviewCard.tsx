import {
  Gem,
  Wallet,
  PiggyBank,
  CreditCard,
  ShoppingBag,
  ArrowUpRight,
  ArrowDownLeft,
  Coins,
} from "lucide-react";

export function OverviewCard({
  label,
  value,
  sub,
  icon,
  color,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  color: "emerald" | "blue" | "violet" | "teal" | "pink" | "rose";
}) {
  const colorMap: Record<string, string> = {
    emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    blue: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    violet: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    teal: "bg-teal-500/10 text-teal-600 dark:text-teal-400",
    pink: "bg-pink-500/10 text-pink-600 dark:text-pink-400",
    rose: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  };
  return (
    <div className="p-4 rounded-2xl border border-border bg-card/60 backdrop-blur-xs flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          {label}
        </span>
        <div className={`p-2 rounded-lg ${colorMap[color]}`}>{icon}</div>
      </div>
      <p className="text-lg font-extrabold text-foreground tracking-tight">{value}</p>
      <span className="text-[11px] text-muted-foreground truncate">{sub}</span>
    </div>
  );
}

export { Gem, Wallet, PiggyBank, CreditCard, ShoppingBag, ArrowUpRight, ArrowDownLeft, Coins };
