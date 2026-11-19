import { useState } from "react";
import { useApp, INVESTMENT_TYPES, type Investment } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export const INV_COLORS = [
  "#8b5cf6",
  "#10b981",
  "#f59e0b",
  "#3b82f6",
  "#ec4899",
  "#06b6d4",
  "#ef4444",
  "#14b8a6",
  "#6366f1",
  "#f97316",
];

export function InvestmentFormDialog({
  open,
  onOpenChange,
  editingInv,
  count,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editingInv: Investment | null;
  count: number;
}) {
  const { addInvestment, updateInvestment, currency } = useApp();
  const [invName, setInvName] = useState("");
  const [invType, setInvType] = useState(INVESTMENT_TYPES[0]!);
  const [invInitial, setInvInitial] = useState("");
  const [invCurrent, setInvCurrent] = useState("");
  const [invColor, setInvColor] = useState(INV_COLORS[0]!);

  // Sync when opening
  useState(() => {});
  // re-init when editingInv changes via key prop on parent instead

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invName.trim()) {
      toast.error("Investment name is required");
      return;
    }
    const initial = parseFloat(invInitial) || 0;
    const current = parseFloat(invCurrent) || initial;
    if (editingInv) {
      updateInvestment(editingInv.id, {
        name: invName.trim(),
        type: invType,
        initialValue: initial,
        currentValue: current,
        color: invColor,
      });
      toast.success("Investment updated");
    } else {
      addInvestment({
        name: invName.trim(),
        type: invType,
        initialValue: initial,
        currentValue: current,
        color: invColor,
      });
      toast.success("Investment added");
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px] p-6 max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            {editingInv ? "Edit Investment" : "Add Investment"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSave} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Name *</Label>
            <Input
              placeholder="e.g. Nifty 50 Index Fund"
              value={invName}
              onChange={(e) => setInvName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Type</Label>
            <Select value={invType} onValueChange={setInvType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INVESTMENT_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                Initial Invested ({currency.symbol}) *
              </Label>
              <Input
                type="number"
                step="any"
                placeholder="0.00"
                value={invInitial}
                onChange={(e) => setInvInitial(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Current Value ({currency.symbol})</Label>
              <Input
                type="number"
                step="any"
                placeholder="0.00"
                value={invCurrent}
                onChange={(e) => setInvCurrent(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Color</Label>
            <div className="flex flex-wrap gap-2">
              {INV_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setInvColor(hex)}
                  className="w-7 h-7 rounded-full transition-transform hover:scale-110"
                  style={{
                    backgroundColor: hex,
                    outline: invColor === hex ? "2px solid #fff" : "none",
                    outlineOffset: "1px",
                  }}
                />
              ))}
            </div>
          </div>
          <DialogFooter className="pt-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-violet-600 hover:bg-violet-700 text-white">
              {editingInv ? "Update" : "Add Investment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ContributionDialog({
  investment,
  onClose,
}: {
  investment: Investment | null;
  onClose: () => void;
}) {
  const { addContribution, currency } = useApp();
  const [contribAmount, setContribAmount] = useState("");
  const [contribDate, setContribDate] = useState(new Date().toISOString().split("T")[0]!);
  const [contribNote, setContribNote] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!investment) return;
    const amt = parseFloat(contribAmount);
    if (isNaN(amt) || amt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    addContribution(investment.id, {
      amount: amt,
      date: contribDate,
      note: contribNote.trim() || undefined,
    });
    toast.success("Money added to investment");
    setContribAmount("");
    setContribNote("");
    setContribDate(new Date().toISOString().split("T")[0]!);
    onClose();
  };

  return (
    <Dialog open={!!investment} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[420px] p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            Add Money to {investment?.name}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Amount ({currency.symbol}) *</Label>
            <Input
              type="number"
              step="any"
              placeholder="0.00"
              value={contribAmount}
              onChange={(e) => setContribAmount(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Date</Label>
            <Input
              type="date"
              value={contribDate}
              onChange={(e) => setContribDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Note (optional)</Label>
            <Textarea
              rows={2}
              placeholder="e.g. Monthly SIP, DCA buy..."
              value={contribNote}
              onChange={(e) => setContribNote(e.target.value)}
              className="resize-none text-xs"
            />
          </div>
          <DialogFooter className="pt-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="bg-violet-600 hover:bg-violet-700 text-white">
              Add Money
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ReturnDialog({
  investment,
  onClose,
}: {
  investment: Investment | null;
  onClose: () => void;
}) {
  const { addReturn, currency } = useApp();
  const [returnAmount, setReturnAmount] = useState("");
  const [returnDate, setReturnDate] = useState(new Date().toISOString().split("T")[0]!);
  const [returnNote, setReturnNote] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!investment) return;
    const amt = parseFloat(returnAmount);
    if (isNaN(amt) || amt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    addReturn(investment.id, {
      amount: amt,
      date: returnDate,
      note: returnNote.trim() || undefined,
    });
    toast.success("Return / withdrawal recorded");
    setReturnAmount("");
    setReturnNote("");
    setReturnDate(new Date().toISOString().split("T")[0]!);
    onClose();
  };

  return (
    <Dialog open={!!investment} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[420px] p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            Record Return / Withdrawal — {investment?.name}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Amount ({currency.symbol}) *</Label>
            <Input
              type="number"
              step="any"
              placeholder="0.00"
              value={returnAmount}
              onChange={(e) => setReturnAmount(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Date</Label>
            <Input
              type="date"
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Note (optional)</Label>
            <Textarea
              rows={2}
              placeholder="e.g. Partial exit, dividend payout, redemption..."
              value={returnNote}
              onChange={(e) => setReturnNote(e.target.value)}
              className="resize-none text-xs"
            />
          </div>
          <DialogFooter className="pt-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white">
              Record Return
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function totalInvested(inv: Investment): number {
  return inv.initialValue + inv.contributions.reduce((s, c) => s + c.amount, 0);
}
export function totalReturns(inv: Investment): number {
  return (inv.returns ?? []).reduce((s, r) => s + r.amount, 0);
}
export function recoveredPct(inv: Investment): number {
  const t = totalInvested(inv);
  return t > 0 ? (totalReturns(inv) / t) * 100 : 0;
}
export function gain(inv: Investment): number {
  return inv.currentValue - totalInvested(inv);
}
export function gainPct(inv: Investment): number {
  const t = totalInvested(inv);
  return t > 0 ? (gain(inv) / t) * 100 : 0;
}
