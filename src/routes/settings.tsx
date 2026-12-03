import { useState, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useApp, DEFAULT_CURRENCIES, type ImportReport } from "@/lib/store";
import {
  Download,
  Upload,
  ClipboardPaste,
  RotateCcw,
  Globe,
  Check,
  ShieldAlert,
} from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { emojiFavicon } from "@/lib/emoji-favicon";
import { GoalsSection } from "@/components/GoalsSection";
import { CategoriesSection } from "@/components/CategoriesSection";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings & Categories — IncomeTracker Pro" },
      {
        name: "description",
        content:
          "Manage categories, default currencies, income goals, JSON backup export and data restoration.",
      },
      { property: "og:title", content: "Settings & Categories — IncomeTracker Pro" },
      {
        property: "og:description",
        content:
          "Configure currency, set income goals, manage categories, and export your data securely.",
      },
    ],
    links: [...emojiFavicon("⚙️")],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { currency, setCurrency, exportDataJSON, importDataJSON, formatAmount, resetToSampleData } =
    useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Import reconciliation report
  const [importReport, setImportReport] = useState<ImportReport | null>(null);
  // Paste JSON dialog
  const [isPasteOpen, setIsPasteOpen] = useState(false);
  const [pasteValue, setPasteValue] = useState("");

  const handlePasteImport = () => {
    if (!pasteValue.trim()) {
      toast.error("Please paste some JSON first.");
      return;
    }
    const report = importDataJSON(pasteValue);
    setImportReport(report);
    setIsPasteOpen(false);
    setPasteValue("");
    if (report.status === "SUCCESS") {
      toast.success(report.message);
    } else if (report.status === "PARTIAL") {
      toast.warning("Import partially succeeded — review the report.");
    } else {
      toast.error(report.message || "Failed to import. Invalid JSON format.");
    }
  };

  const handleDownloadBackup = () => {
    const jsonStr = exportDataJSON();
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `IncomeTracker_Backup_${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Backup downloaded successfully!");
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const report = importDataJSON(content);
      setImportReport(report);
      if (report.status === "SUCCESS") {
        toast.success(report.message);
      } else if (report.status === "PARTIAL") {
        toast.warning("Import partially succeeded — review the report.");
      } else {
        toast.error(report.message || "Failed to restore backup. Invalid JSON file format.");
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div>
        <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
          Settings
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Customize currency, set income goals, manage categories, and handle backups.
        </p>
      </div>

      {/* Global Currency Preference Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-foreground tracking-tight flex items-center gap-2">
              <Globe className="w-5 h-5 text-blue-600" />
              Currency & Region
            </h3>
            <p className="text-xs text-muted-foreground">
              Choose the primary currency displayed throughout the app
            </p>
          </div>
        </div>

        <div className="p-4 sm:p-6 bg-card border border-border rounded-2xl shadow-xs">
          <div className="max-w-md space-y-2">
            <Label
              htmlFor="currency-select"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Select Currency
            </Label>
            <Select
              value={currency.code}
              onValueChange={(code) => {
                const found = DEFAULT_CURRENCIES.find((c) => c.code === code);
                if (found) {
                  setCurrency(found);
                  toast.success(`Currency changed to ${found.symbol} (${found.code})`);
                }
              }}
            >
              <SelectTrigger id="currency-select" className="h-10 text-sm">
                <SelectValue placeholder="Select currency" />
              </SelectTrigger>
              <SelectContent>
                {DEFAULT_CURRENCIES.map((c) => (
                  <SelectItem key={c.code} value={c.code}>
                    <div className="flex items-center gap-2">
                      <span className="font-bold w-6">{c.symbol}</span>
                      <span>{c.code}</span>
                      <span className="text-xs text-muted-foreground">({c.locale})</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      {/* Income Goals */}
      <GoalsSection />

      {/* Manage Categories */}
      <CategoriesSection />

      {/* Data Management Section */}
      <section className="space-y-4 pt-6 border-t border-border">
        <div>
          <h3 className="text-lg font-bold text-foreground tracking-tight">Data Management</h3>
          <p className="text-xs text-muted-foreground">
            Export a full JSON backup of your records or restore from file
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Export Data Card */}
          <div className="bg-card rounded-2xl shadow-xs border border-border p-6 flex flex-col justify-between">
            <div className="flex items-center gap-3.5 mb-5">
              <div className="p-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl">
                <Download className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-base text-foreground">Export Data</h4>
                <p className="text-xs text-muted-foreground">
                  Save a complete local JSON backup of your transactions & categories
                </p>
              </div>
            </div>

            <Button
              onClick={handleDownloadBackup}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold h-10 shadow-xs"
            >
              <Download className="w-4 h-4 mr-2" />
              Download Backup
            </Button>
          </div>

          {/* Import Data Card */}
          <div className="bg-card rounded-2xl shadow-xs border border-border p-6 flex flex-col justify-between">
            <div className="flex items-center gap-3.5 mb-5">
              <div className="p-3 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-base text-foreground">Import Data</h4>
                <p className="text-xs text-muted-foreground">
                  Restore from a backup file or paste a{" "}
                  <code className="text-[11px] bg-muted px-1 py-0.5 rounded">
                    {"{ incomes: [...] }"}
                  </code>{" "}
                  export
                </p>
              </div>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              accept=".json,application/json"
              className="hidden"
              onChange={handleFileSelect}
            />

            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 font-semibold h-10"
              >
                <Upload className="w-4 h-4 mr-2" />
                Select File
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setPasteValue("");
                  setIsPasteOpen(true);
                }}
                className="flex-1 font-semibold h-10"
              >
                <ClipboardPaste className="w-4 h-4 mr-2" />
                Paste JSON
              </Button>
            </div>
          </div>
        </div>

        {/* Reset / Sample Data utility */}
        <div className="pt-4 flex items-center justify-between p-4 rounded-xl border border-border bg-muted/20">
          <div>
            <p className="text-sm font-semibold text-foreground">Reset Demo Data</p>
            <p className="text-xs text-muted-foreground">
              Restore default rich sample transactions and pre-configured categories
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (confirm("Reset all data to default demo transactions?")) {
                resetToSampleData();
                toast.success("Reset to sample data completed");
              }
            }}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset Data
          </Button>
        </div>
      </section>

      {/* Paste JSON Dialog (mobile-friendly) */}
      <Dialog open={isPasteOpen} onOpenChange={setIsPasteOpen}>
        <DialogContent className="sm:max-w-[520px] p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Paste JSON</DialogTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Paste a v2.0 tracker backup, a{" "}
              <code className="text-[11px] bg-muted px-1 py-0.5 rounded">
                {"{ incomes: [...] }"}
              </code>{" "}
              export, or a full app backup. Importing{" "}
              <span className="font-semibold text-foreground">replaces</span> your current data.
            </p>
          </DialogHeader>
          <div className="py-2">
            <Textarea
              rows={10}
              placeholder='{"incomes": [...], "categories": [...], "debts": [...], "people": [...]}'
              value={pasteValue}
              onChange={(e) => setPasteValue(e.target.value)}
              className="text-xs font-mono resize-none"
            />
          </div>
          <DialogFooter className="pt-3 flex sm:justify-between items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsPasteOpen(false);
                setPasteValue("");
              }}
              className="h-10 text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handlePasteImport}
              className="h-10 px-5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
            >
              Import &amp; Replace
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import Reconciliation Report Dialog */}
      <Dialog open={!!importReport} onOpenChange={(o) => !o && setImportReport(null)}>
        <DialogContent className="sm:max-w-[560px] p-6 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              {importReport?.status === "SUCCESS" ? (
                <Check className="w-5 h-5 text-emerald-600" />
              ) : importReport?.status === "PARTIAL" ? (
                <ShieldAlert className="w-5 h-5 text-amber-600" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-rose-600" />
              )}
              Import{" "}
              {importReport?.status === "SUCCESS"
                ? "Successful"
                : importReport?.status === "PARTIAL"
                  ? "Partial"
                  : "Failed"}
            </DialogTitle>
          </DialogHeader>
          {importReport && (
            <div className="py-2 space-y-4">
              <p className="text-sm text-foreground">{importReport.message}</p>

              {importReport.format && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-muted-foreground uppercase tracking-wider">
                    Format
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-muted text-foreground font-medium">
                    {importReport.format}
                  </span>
                  {importReport.version && (
                    <span className="px-2 py-0.5 rounded-full bg-muted text-foreground font-medium">
                      v{importReport.version}
                    </span>
                  )}
                </div>
              )}

              {/* Counts table */}
              <div className="rounded-xl border border-border overflow-hidden">
                <div className="grid grid-cols-5 gap-2 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground bg-muted/40">
                  <div>Collection</div>
                  <div className="text-right">Source</div>
                  <div className="text-right">Imported</div>
                  <div className="text-right">Skipped</div>
                  <div className="text-right">Conflicts</div>
                </div>
                {(["incomes", "categories", "debts", "people"] as const).map((key) => {
                  const c = importReport.counts[key];
                  return (
                    <div
                      key={key}
                      className="grid grid-cols-5 gap-2 px-3 py-2 text-xs border-t border-border"
                    >
                      <div className="font-medium capitalize text-foreground">{key}</div>
                      <div className="text-right text-muted-foreground">{c.source}</div>
                      <div className="text-right font-semibold text-foreground">{c.imported}</div>
                      <div className="text-right text-amber-600">{c.skipped || ""}</div>
                      <div className="text-right text-rose-600">{c.conflicted || ""}</div>
                    </div>
                  );
                })}
              </div>

              {/* Totals reconciliation */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Incomes total
                  </p>
                  <p className="text-sm font-bold text-foreground">
                    src {formatAmount(importReport.totals.incomes.source)}
                  </p>
                  <p className="text-sm font-bold text-emerald-600">
                    dest {formatAmount(importReport.totals.incomes.destination)}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Debts total
                  </p>
                  <p className="text-sm font-bold text-foreground">
                    src {formatAmount(importReport.totals.debts.source)}
                  </p>
                  <p className="text-sm font-bold text-rose-600">
                    dest {formatAmount(importReport.totals.debts.destination)}
                  </p>
                </div>
              </div>

              {/* Match confirmation */}
              {importReport.status !== "FAILED" && (
                <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  {importReport.totals.incomes.source === importReport.totals.incomes.destination &&
                  importReport.totals.debts.source === importReport.totals.debts.destination
                    ? "All IDs and totals reconciled successfully."
                    : "Some records were skipped — totals differ from source."}
                </div>
              )}

              {/* Errors */}
              {importReport.errors.length > 0 && (
                <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/60 dark:bg-rose-950/30 p-3">
                  <p className="text-xs font-semibold text-rose-700 dark:text-rose-300 mb-1.5">
                    Validation errors ({importReport.errors.length})
                  </p>
                  <ul className="space-y-1 max-h-40 overflow-y-auto">
                    {importReport.errors.slice(0, 20).map((err, i) => (
                      <li
                        key={i}
                        className="text-[11px] text-rose-700 dark:text-rose-300 font-mono"
                      >
                        {err}
                      </li>
                    ))}
                    {importReport.errors.length > 20 && (
                      <li className="text-[11px] text-muted-foreground">
                        …and {importReport.errors.length - 20} more
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {/* Warnings */}
              {importReport.warnings.length > 0 && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/30 p-3">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 mb-1.5">
                    Warnings ({importReport.warnings.length})
                  </p>
                  <ul className="space-y-1 max-h-32 overflow-y-auto">
                    {importReport.warnings.slice(0, 20).map((w, i) => (
                      <li
                        key={i}
                        className="text-[11px] text-amber-700 dark:text-amber-300 font-mono"
                      >
                        {w}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
          <DialogFooter className="pt-3">
            <Button
              type="button"
              onClick={() => setImportReport(null)}
              className="h-10 px-5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
