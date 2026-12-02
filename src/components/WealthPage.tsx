import { useState, useMemo } from "react";
import { useApp, type WealthItem } from "@/lib/store";
import {
  Plus,
  Gem,
  Edit2,
  Trash2,
  Wallet,
  TrendingUp,
  Layers,
  Coins,
  HandCoins,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useConfirm } from "@/components/useConfirm";

const WEALTH_COLORS = [
  "#10b981",
  "#3b82f6",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#ef4444",
  "#14b8a6",
  "#6366f1",
  "#f97316",
];

export function WealthPage() {
  const {
    wealthCategories,
    wealthItems,
    addWealthItem,
    updateWealthItem,
    deleteWealthItem,
    addWealthCategory,
    deleteWealthCategory,
    formatAmount,
    currency,
    transactions,
    getSettledAmount,
  } = useApp();

  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const { confirm, dialog: confirmDialog } = useConfirm();
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WealthItem | null>(null);

  const totalWealth = useMemo(() => wealthItems.reduce((s, i) => s + i.amount, 0), [wealthItems]);

  // Outstanding lent amount: money lent out (debt mode, "given" flow) that is
  // still owed back to you (amount minus any settlements received).
  const lentOutstanding = useMemo(() => {
    return transactions
      .filter((t) => t.mode === "debt" && t.flowType === "given")
      .reduce((sum, t) => sum + Math.max(0, t.amount - getSettledAmount(t.id)), 0);
  }, [transactions, getSettledAmount]);

  const lentCount = useMemo(
    () => transactions.filter((t) => t.mode === "debt" && t.flowType === "given").length,
    [transactions],
  );

  // Net wealth includes assets + outstanding money lent to others.
  const netWealth = totalWealth + lentOutstanding;

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    wealthItems.forEach((i) => map.set(i.categoryId, (map.get(i.categoryId) || 0) + i.amount));
    return map;
  }, [wealthItems]);

  const catNameMap = useMemo(
    () => new Map(wealthCategories.map((c) => [c.id, c])),
    [wealthCategories],
  );
  const topCategory = useMemo<{ id: string; amount: number } | null>(() => {
    let top: { id: string; amount: number } | null = null;
    byCategory.forEach((amount, id) => {
      if (!top || amount > top.amount) top = { id, amount };
    });
    return top;
  }, [byCategory]);
  const largestAsset = useMemo(() => {
    if (wealthItems.length === 0) return null;
    return [...wealthItems].sort((a, b) => b.amount - a.amount)[0]!;
  }, [wealthItems]);

  const openAdd = () => {
    setEditingItem(null);
    setIsItemModalOpen(true);
  };
  const openEdit = (item: WealthItem) => {
    setEditingItem(item);
    setIsItemModalOpen(true);
  };
  const handleDelete = async (item: WealthItem) => {
    const ok = await confirm({
      title: `Delete "${item.name}"?`,
      description: `This wealth item will be permanently removed from your portfolio. This cannot be undone.`,
      confirmLabel: "Delete",
    });
    if (ok) {
      deleteWealthItem(item.id);
      toast.success("Wealth item removed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              Net Worth
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            Wealth
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Track all your assets across categories — cash, real estate, gold, vehicles and more.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setIsCatModalOpen(true)} className="h-9">
            <Layers className="w-4 h-4 mr-1.5" />
            Category
          </Button>
          <Button
            onClick={openAdd}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold h-9 shadow-sm"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Add Asset
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl shadow-md border-0 p-6 text-white bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 relative overflow-hidden group sm:col-span-2 lg:col-span-2">
          <div className="absolute -right-6 -bottom-6 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition-transform duration-500" />
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl">
              <Wallet className="w-6 h-6 text-white" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full text-emerald-100 bg-emerald-900/40 border border-white/15">
              Net Worth
            </span>
          </div>
          <p className="text-sm mb-1 text-emerald-100 font-medium">Net Wealth</p>
          <h3 className="text-3xl font-extrabold tracking-tight">{formatAmount(netWealth)}</h3>
          <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-emerald-100">
            <span className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <Gem className="w-3 h-3" />
                {formatAmount(totalWealth)}
              </span>
              {lentOutstanding > 0 && (
                <span className="flex items-center gap-1">
                  <HandCoins className="w-3 h-3" />+{formatAmount(lentOutstanding)}
                </span>
              )}
            </span>
            <span className="font-semibold">{currency.code}</span>
          </div>
        </div>

        <div className="rounded-2xl shadow-xs p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-amber-500/10 rounded-xl">
              <HandCoins className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-full">
              Receivable
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Lent Out</p>
          <h3 className="text-xl font-extrabold text-foreground tracking-tight">
            {formatAmount(lentOutstanding)}
          </h3>
          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {lentCount} active loan{lentCount === 1 ? "" : "s"}
            </span>
            <span>Outstanding</span>
          </div>
        </div>

        <div className="rounded-2xl shadow-xs p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-blue-500/10 rounded-xl">
              <Layers className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <span className="text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-500/10 px-2.5 py-1 rounded-full">
              Top Category
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Largest Category</p>
          <h3 className="text-xl font-extrabold text-foreground tracking-tight truncate">
            {topCategory ? (catNameMap.get(topCategory.id)?.name ?? "—") : "—"}
          </h3>
          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span>{topCategory ? formatAmount(topCategory.amount) : "—"}</span>
            <span>{wealthCategories.length} categories</span>
          </div>
        </div>
      </div>

      {/* Largest asset — full width row */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1">
        <div className="rounded-2xl shadow-xs p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-violet-500/10 rounded-xl">
              <Gem className="w-6 h-6 text-violet-600 dark:text-violet-400" />
            </div>
            <span className="text-xs font-semibold text-violet-700 dark:text-violet-300 bg-violet-500/10 px-2.5 py-1 rounded-full">
              Largest Asset
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Biggest Holding</p>
          <h3 className="text-xl font-extrabold text-foreground tracking-tight truncate">
            {largestAsset ? largestAsset.name : "—"}
          </h3>
          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span>{largestAsset ? formatAmount(largestAsset.amount) : "—"}</span>
            <span>
              {largestAsset && totalWealth > 0
                ? `${((largestAsset.amount / totalWealth) * 100).toFixed(1)}%`
                : "—"}
            </span>
          </div>
        </div>
      </div>

      {/* Category breakdown */}
      {wealthCategories.length > 0 && (
        <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
          {wealthCategories.map((c) => {
            const amt = byCategory.get(c.id) || 0;
            const pct = totalWealth > 0 ? (amt / totalWealth) * 100 : 0;
            return (
              <div
                key={c.id}
                className="p-5 rounded-2xl border border-border bg-card shadow-xs hover:border-border/80 transition-all"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: c.color }}
                    />
                    <span className="text-sm font-semibold text-foreground">{c.name}</span>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                    {pct.toFixed(1)}%
                  </span>
                </div>
                <p className="text-xl font-bold text-foreground tracking-tight">
                  {formatAmount(amt)}
                </p>
                <div className="w-full bg-muted h-1.5 rounded-full mt-3 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: c.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Holdings list */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground tracking-tight">Assets</h3>
          <span className="text-xs text-muted-foreground">{wealthItems.length} items</span>
        </div>

        {wealthItems.length === 0 ? (
          <div className="p-12 text-center bg-card rounded-2xl border border-border">
            <div className="inline-flex p-3 rounded-full bg-muted text-muted-foreground mb-3">
              <Gem className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-foreground">No assets tracked yet</p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              Add your first asset to start building your net worth picture.
            </p>
            <Button
              onClick={openAdd}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Asset
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
            {wealthItems.map((item) => {
              const cat = catNameMap.get(item.categoryId);
              const pct = totalWealth > 0 ? (item.amount / totalWealth) * 100 : 0;
              return (
                <div
                  key={item.id}
                  className="p-5 rounded-2xl border border-border bg-card shadow-xs hover:border-border/80 transition-all"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-bold text-white shadow-xs"
                        style={{ backgroundColor: item.color }}
                      >
                        {item.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-foreground truncate">
                          {item.name}
                        </h4>
                        <span className="text-[11px] text-muted-foreground">
                          {cat?.name ?? "Uncategorized"}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openEdit(item)}
                        className="p-1.5 text-muted-foreground hover:text-blue-600 rounded-lg hover:bg-muted transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item)}
                        className="p-1.5 text-muted-foreground hover:text-rose-600 rounded-lg hover:bg-muted transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-2xl font-extrabold text-foreground tracking-tight">
                    {formatAmount(item.amount)}
                  </p>
                  {item.note && (
                    <p className="text-xs text-muted-foreground mt-1 truncate">{item.note}</p>
                  )}
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-muted-foreground">Share of wealth</span>
                      <span className="font-semibold text-foreground">{pct.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <WealthItemDialog
        open={isItemModalOpen}
        onOpenChange={setIsItemModalOpen}
        editing={editingItem}
      />
      <WealthCategoryDialog
        open={isCatModalOpen}
        onOpenChange={setIsCatModalOpen}
        onAdd={(name, color) => {
          addWealthCategory({ name, color });
          toast.success("Category added");
        }}
        categories={wealthCategories}
        onDelete={(id) => {
          deleteWealthCategory(id);
          toast.success("Category removed");
        }}
      />
    </div>
  );
}

function WealthItemDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: WealthItem | null;
}) {
  const { wealthCategories, addWealthItem, updateWealthItem, currency } = useApp();
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [color, setColor] = useState(WEALTH_COLORS[0]!);

  // sync when opening
  useMemo(() => {
    if (open) {
      if (editing) {
        setName(editing.name);
        setCategoryId(editing.categoryId);
        setAmount(String(editing.amount));
        setNote(editing.note ?? "");
        setColor(editing.color);
      } else {
        setName("");
        setCategoryId(wealthCategories[0]?.id ?? "");
        setAmount("");
        setNote("");
        setColor(WEALTH_COLORS[0]!);
      }
    }
  }, [open, editing, wealthCategories]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Asset name is required");
      return;
    }
    const amt = parseFloat(amount) || 0;
    if (!categoryId) {
      toast.error("Select a category");
      return;
    }
    if (editing) {
      updateWealthItem(editing.id, {
        name: name.trim(),
        categoryId,
        amount: amt,
        note: note.trim() || undefined,
        color,
      });
      toast.success("Asset updated");
    } else {
      addWealthItem({
        name: name.trim(),
        categoryId,
        amount: amt,
        note: note.trim() || undefined,
        color,
      });
      toast.success("Asset added");
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px] p-6 max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            {editing ? "Edit Asset" : "Add Asset"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSave} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Name *</Label>
            <Input
              placeholder="e.g. Savings Account"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Category</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {wealthCategories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                      <span>{c.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Value ({currency.symbol}) *</Label>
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
            <Label className="text-xs font-semibold">Note (optional)</Label>
            <Textarea
              rows={2}
              placeholder="e.g. Primary residence, emergency fund..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="resize-none text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Color</Label>
            <div className="flex flex-wrap gap-2">
              {WEALTH_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  className="w-7 h-7 rounded-full transition-transform hover:scale-110"
                  style={{
                    backgroundColor: hex,
                    outline: color === hex ? "2px solid #fff" : "none",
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
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white">
              {editing ? "Update" : "Add Asset"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function WealthCategoryDialog({
  open,
  onOpenChange,
  onAdd,
  categories,
  onDelete,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onAdd: (name: string, color: string) => void;
  categories: { id: string; name: string; color: string }[];
  onDelete: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(WEALTH_COLORS[0]!);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim(), color);
    setName("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px] p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">Wealth Categories</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleAdd} className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">New Category Name</Label>
            <Input
              placeholder="e.g. Crypto Holdings"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Color</Label>
            <div className="flex flex-wrap gap-2">
              {WEALTH_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  className="w-7 h-7 rounded-full transition-transform hover:scale-110"
                  style={{
                    backgroundColor: hex,
                    outline: color === hex ? "2px solid #fff" : "none",
                    outlineOffset: "1px",
                  }}
                />
              ))}
            </div>
          </div>
          <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
            <Plus className="w-4 h-4 mr-1.5" />
            Add Category
          </Button>
        </form>
        <div className="mt-2 space-y-2 max-h-48 overflow-y-auto">
          {categories.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-card"
            >
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color }} />
                <span className="text-sm font-medium text-foreground">{c.name}</span>
              </div>
              <button
                onClick={() => onDelete(c.id)}
                className="p-1.5 text-muted-foreground hover:text-rose-600 rounded-lg hover:bg-muted transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
