import { useState } from "react";
import { Target } from "lucide-react";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export function GoalsSection() {
  const { monthlyIncomeGoal, setMonthlyIncomeGoal, formatAmount } = useApp();
  const [goalInput, setGoalInput] = useState(String(monthlyIncomeGoal || ""));

  const handleSave = () => {
    const value = Number(goalInput);
    if (!goalInput.trim() || Number.isNaN(value) || value < 0) {
      toast.error("Enter a valid monthly income goal");
      return;
    }
    setMonthlyIncomeGoal(value);
    toast.success(`Monthly income goal set to ${formatAmount(value)}`);
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-foreground tracking-tight flex items-center gap-2">
            <Target className="w-5 h-5 text-amber-600" />
            Income Goals
          </h3>
          <p className="text-xs text-muted-foreground">
            Set a monthly income target — used across insights and the dashboard
          </p>
        </div>
      </div>

      <div className="p-4 sm:p-6 bg-card border border-border rounded-2xl shadow-xs">
        <div className="max-w-md space-y-3">
          <Label
            htmlFor="income-goal"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Monthly Income Goal
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="income-goal"
              type="number"
              min={0}
              inputMode="decimal"
              placeholder="e.g. 200000"
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              className="h-10 text-sm"
            />
            <Button
              type="button"
              onClick={handleSave}
              className="h-10 px-5 text-sm font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-xs"
            >
              Save Goal
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Current target:{" "}
            <span className="font-semibold text-foreground">{formatAmount(monthlyIncomeGoal)}</span>{" "}
            / month
          </p>
        </div>
      </div>
    </section>
  );
}
