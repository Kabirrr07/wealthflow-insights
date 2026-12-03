import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DialogFooter } from "@/components/ui/dialog";

export interface EditEntryPayload {
  investmentId: string;
  entryId: string;
  kind: "investment" | "return";
  amount: number;
  date: string;
  note: string;
}

export function InvestmentEditEntryForm({
  entry,
  onSave,
  onCancel,
  currencySymbol,
}: {
  entry: EditEntryPayload;
  onSave: (amount: number, date: string, note: string) => void;
  onCancel: () => void;
  currencySymbol: string;
}) {
  const [amount, setAmount] = useState(String(entry.amount));
  const [date, setDate] = useState(entry.date);
  const [note, setNote] = useState(entry.note ?? "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) return;
    onSave(amt, date, note);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 py-2">
      <div className="space-y-1.5">
        <Label className="text-xs font-semibold">Amount ({currencySymbol}) *</Label>
        <Input
          type="number"
          step="any"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs font-semibold">Date</Label>
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs font-semibold">Note (optional)</Label>
        <Textarea
          rows={2}
          placeholder="Add a note..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="resize-none text-xs"
        />
      </div>
      <DialogFooter className="pt-3">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          className={
            entry.kind === "investment"
              ? "bg-violet-600 hover:bg-violet-700 text-white"
              : "bg-emerald-600 hover:bg-emerald-700 text-white"
          }
        >
          Save Changes
        </Button>
      </DialogFooter>
    </form>
  );
}
