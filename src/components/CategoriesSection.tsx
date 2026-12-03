import { useState } from "react";
import { useApp, type Category } from "@/lib/store";
import { Plus, Pen, Trash2 } from "lucide-react";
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
import { toast } from "sonner";

const PRESET_COLORS = [
  "#10b981", // emerald
  "#3b82f6", // blue
  "#8b5cf6", // purple
  "#f59e0b", // amber
  "#06b6d4", // cyan
  "#ec4899", // pink
  "#ef4444", // red
  "#6366f1", // indigo
  "#6b7280", // gray
  "#14b8a6", // teal
];

export function CategoriesSection() {
  const { categories, addCategory, updateCategory, deleteCategory, mode } = useApp();

  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState("");
  const [catColor, setCatColor] = useState(PRESET_COLORS[0] || "#10b981");
  const [catMode, setCatMode] = useState<"income" | "debt" | "both">("income");

  const openAddCategory = () => {
    setEditingCat(null);
    setCatName("");
    // Auto-select the first preset color not already used by existing categories
    const usedColors = new Set(categories.map((c) => c.color.toLowerCase()));
    const nextColor =
      PRESET_COLORS.find((hex) => !usedColors.has(hex.toLowerCase())) ??
      PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)] ??
      "#10b981";
    setCatColor(nextColor);
    setCatMode(mode);
    setIsCatModalOpen(true);
  };

  const openEditCategory = (cat: Category) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatColor(cat.color);
    setCatMode(cat.mode);
    setIsCatModalOpen(true);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      toast.error("Category name is required");
      return;
    }

    if (editingCat) {
      updateCategory(editingCat.id, {
        name: catName.trim(),
        color: catColor,
        mode: catMode,
      });
      toast.success("Category updated");
    } else {
      addCategory({
        name: catName.trim(),
        color: catColor,
        mode: catMode,
      });
      toast.success("Category added");
    }
    setIsCatModalOpen(false);
  };

  const handleDeleteCategory = (cat: Category) => {
    if (confirm(`Delete category "${cat.name}"?`)) {
      deleteCategory(cat.id);
      toast.success("Category removed");
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-foreground tracking-tight">Manage Categories</h3>
          <p className="text-xs text-muted-foreground">
            Create and organize transaction categories with color badges
          </p>
        </div>
        <Button
          onClick={openAddCategory}
          variant="outline"
          className="text-xs sm:text-sm h-9 font-medium"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Add Category
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex items-center justify-between p-3.5 bg-card border border-border rounded-xl shadow-xs hover:border-border/80 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-4 h-4 rounded-full shrink-0 shadow-xs"
                style={{ backgroundColor: cat.color }}
              />
              <div>
                <span className="font-semibold text-sm text-foreground">{cat.name}</span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider block">
                  {cat.mode === "both" ? "All Modes" : cat.mode}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => openEditCategory(cat)}
                className="p-1.5 text-muted-foreground hover:text-blue-600 transition-colors rounded-lg hover:bg-muted"
                title="Edit category"
              >
                <Pen className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDeleteCategory(cat)}
                className="p-1.5 text-muted-foreground hover:text-rose-600 transition-colors rounded-lg hover:bg-muted"
                title="Delete category"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Category Dialog */}
      <Dialog open={isCatModalOpen} onOpenChange={setIsCatModalOpen}>
        <DialogContent className="sm:max-w-[420px] p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {editingCat ? "Edit Category" : "Add Category"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveCategory} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="catName" className="text-xs font-semibold">
                Category Name *
              </Label>
              <Input
                id="catName"
                placeholder="e.g. Consulting, Royalties, E-commerce..."
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                required
              />
            </div>

            {/* Applicable Mode */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Mode Availability</Label>
              <Select value={catMode} onValueChange={(val: any) => setCatMode(val)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">Income Only</SelectItem>
                  <SelectItem value="debt">Debt Only</SelectItem>
                  <SelectItem value="both">Both Income & Debt</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Color Swatch Picker */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Color Badge</Label>
              <div className="flex flex-wrap gap-2 pt-1">
                {PRESET_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setCatColor(hex)}
                    className="w-7 h-7 rounded-full flex items-center justify-center transition-transform hover:scale-110 relative"
                    style={{ backgroundColor: hex }}
                  >
                    {catColor === hex && <Check className="w-4 h-4 text-white" />}
                  </button>
                ))}
              </div>
            </div>

            <DialogFooter className="pt-3">
              <Button type="button" variant="outline" onClick={() => setIsCatModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">
                {editingCat ? "Update Category" : "Add Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function Check({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
