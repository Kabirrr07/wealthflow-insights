import type {
  Category,
  CurrencyConfig,
  EMI,
  Expense,
  Investment,
  InvestmentContribution,
  Mode,
  Person,
  Purchase,
  Settlement,
  Transaction,
  TransactionType,
  WealthCategory,
  WealthItem,
} from "./types";

export interface ImportReport {
  status: "SUCCESS" | "PARTIAL" | "FAILED";
  message: string;
  counts: {
    incomes: { source: number; imported: number; skipped: number; conflicted: number };
    categories: { source: number; imported: number; skipped: number; conflicted: number };
    debts: { source: number; imported: number; skipped: number; conflicted: number };
    people: { source: number; imported: number; skipped: number; conflicted: number };
  };
  totals: {
    incomes: { source: number; destination: number };
    debts: { source: number; destination: number };
  };
  errors: string[];
  warnings: string[];
  version?: string;
  exportDate?: string;
  format: "v2" | "incomes-only" | "full-backup";
}

export interface ImportResult {
  report: ImportReport;
  transactions: Transaction[];
  categories: Category[];
  investments?: Investment[];
  wealthCategories?: WealthCategory[];
  wealthItems?: WealthItem[];
  emis?: EMI[];
  purchases?: Purchase[];
  expenses?: Expense[];
  settlements?: Settlement[];
  currency?: CurrencyConfig;
  monthlyIncomeGoal?: number;
}

function emptyReport(status: ImportReport["status"], message: string): ImportReport {
  return {
    status,
    message,
    counts: {
      incomes: { source: 0, imported: 0, skipped: 0, conflicted: 0 },
      categories: { source: 0, imported: 0, skipped: 0, conflicted: 0 },
      debts: { source: 0, imported: 0, skipped: 0, conflicted: 0 },
      people: { source: 0, imported: 0, skipped: 0, conflicted: 0 },
    },
    totals: {
      incomes: { source: 0, destination: 0 },
      debts: { source: 0, destination: 0 },
    },
    errors: [],
    warnings: [],
    format: "v2",
  };
}

function isValidDate(d: string): boolean {
  if (typeof d !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const dt = new Date(d + "T00:00:00");
  return !isNaN(dt.getTime());
}

function isValidIsoTimestamp(d: any): boolean {
  if (typeof d !== "string") return false;
  const dt = new Date(d);
  return !isNaN(dt.getTime());
}

/**
 * Build a display title when the source note is empty.
 * For incomes: prefer the category name; for debts: prefer the borrower/person name.
 */
function deriveTitle(note: string, fallback: string): string {
  if (typeof note === "string" && note.trim() !== "") return note;
  return fallback || "Untitled";
}

/**
 * Parse + validate a tracker backup JSON and produce the replacement data.
 * PURE function: does not touch storage. The caller commits the returned data.
 * Per user requirement, import REPLACES existing data (previous data is gone).
 */
export function parseImport(jsonStr: string): ImportResult {
  let parsed: any;
  try {
    parsed = JSON.parse(jsonStr);
  } catch {
    const report = emptyReport("FAILED", "Invalid JSON: the file could not be parsed.");
    report.errors.push("JSON parse error — the content is not valid JSON.");
    return { report, transactions: [], categories: [] };
  }

  if (parsed == null || typeof parsed !== "object" || Array.isArray(parsed)) {
    const report = emptyReport("FAILED", "Invalid format: expected a JSON object.");
    report.errors.push("Root is not an object.");
    return { report, transactions: [], categories: [] };
  }

  // Format C: full app backup { transactions, categories, investments, wealth..., emis, ... }
  // This is what exportDataJSON() produces and is the only format that preserves
  // the full dataset (investments, wealth, EMIs, purchases, expenses, settlements).
  // It must be detected FIRST: it contains a `categories` array, which would
  // otherwise be misread as a v2 backup.
  if (Array.isArray(parsed.transactions)) return importFullBackup(parsed);

  // Format A: v2.0 tracker backup { incomes, categories, debts, people, exportDate, version }
  // `debts` and `people` arrays are unique to this format (the full backup has
  // neither), so they are the reliable discriminator.
  if (Array.isArray(parsed.debts) || Array.isArray(parsed.people)) return importV2Backup(parsed);

  // Format B: legacy lightweight { incomes: [...] } with no debts/people/version
  if (Array.isArray(parsed.incomes)) return importIncomesOnly(parsed);

  const report = emptyReport(
    "FAILED",
    "Unrecognized format. Expected a v2.0 tracker backup, a { incomes: [...] } export, or a full app backup.",
  );
  report.errors.push("No recognized top-level collections found.");
  return { report, transactions: [], categories: [] };
}

// ---- Format A: v2.0 tracker backup ----
function importV2Backup(parsed: any): ImportResult {
  const report: ImportReport = {
    ...emptyReport("SUCCESS", ""),
    format: "v2",
    version: typeof parsed.version === "string" ? parsed.version : undefined,
    exportDate: isValidIsoTimestamp(parsed.exportDate) ? parsed.exportDate : undefined,
  };

  const requiredKeys = ["incomes", "categories", "debts", "people", "exportDate", "version"];
  for (const k of requiredKeys) {
    if (!(k in parsed)) report.errors.push(`Missing required top-level key: "${k}".`);
  }
  for (const k of ["incomes", "categories", "debts", "people"]) {
    if (k in parsed && !Array.isArray(parsed[k])) report.errors.push(`"${k}" must be an array.`);
  }
  if (parsed.version !== undefined && typeof parsed.version !== "string") {
    report.errors.push('"version" must be a string.');
  }
  if (parsed.exportDate !== undefined && !isValidIsoTimestamp(parsed.exportDate)) {
    report.errors.push('"exportDate" must be a valid ISO-8601 timestamp.');
  }
  if (report.errors.length > 0) {
    report.status = "FAILED";
    report.message = "Validation failed. No data was written.";
    return { report, transactions: [], categories: [] };
  }

  const incomesRaw: any[] = Array.isArray(parsed.incomes) ? parsed.incomes : [];
  const categoriesRaw: any[] = Array.isArray(parsed.categories) ? parsed.categories : [];
  const debtsRaw: any[] = Array.isArray(parsed.debts) ? parsed.debts : [];
  const peopleRaw: any[] = Array.isArray(parsed.people) ? parsed.people : [];

  report.counts.incomes.source = incomesRaw.length;
  report.counts.categories.source = categoriesRaw.length;
  report.counts.debts.source = debtsRaw.length;
  report.counts.people.source = peopleRaw.length;

  // --- Categories (preserve IDs exactly) ---
  const importedCategories: Category[] = [];
  const categoryIdSet = new Set<string>();
  const categoryIdToName = new Map<string, string>();
  for (let i = 0; i < categoriesRaw.length; i++) {
    const c = categoriesRaw[i];
    if (c == null || typeof c !== "object") {
      report.errors.push(`categories[${i}]: not an object.`);
      report.counts.categories.skipped++;
      continue;
    }
    if (typeof c.id !== "string" || c.id === "") {
      report.errors.push(`categories[${i}]: missing or invalid "id".`);
      report.counts.categories.skipped++;
      continue;
    }
    if (categoryIdSet.has(c.id)) {
      report.errors.push(`categories: duplicate id "${c.id}".`);
      report.counts.categories.conflicted++;
      continue;
    }
    if (typeof c.name !== "string") {
      report.errors.push(`categories[${i}] (id="${c.id}"): "name" must be a string.`);
      report.counts.categories.skipped++;
      continue;
    }
    if (typeof c.color !== "string") {
      report.errors.push(`categories[${i}] (id="${c.id}"): "color" must be a string.`);
      report.counts.categories.skipped++;
      continue;
    }
    categoryIdSet.add(c.id);
    categoryIdToName.set(c.id, c.name);
    importedCategories.push({ id: c.id, name: c.name, color: c.color, mode: "income" });
    report.counts.categories.imported++;
  }

  // --- People (preserve IDs exactly) ---
  const importedPeople: Person[] = [];
  const personIdSet = new Set<string>();
  const personIdToName = new Map<string, string>();
  for (let i = 0; i < peopleRaw.length; i++) {
    const p = peopleRaw[i];
    if (p == null || typeof p !== "object") {
      report.errors.push(`people[${i}]: not an object.`);
      report.counts.people.skipped++;
      continue;
    }
    if (typeof p.id !== "string" || p.id === "") {
      report.errors.push(`people[${i}]: missing or invalid "id".`);
      report.counts.people.skipped++;
      continue;
    }
    if (personIdSet.has(p.id)) {
      report.errors.push(`people: duplicate id "${p.id}".`);
      report.counts.people.conflicted++;
      continue;
    }
    if (typeof p.name !== "string") {
      report.errors.push(`people[${i}] (id="${p.id}"): "name" must be a string.`);
      report.counts.people.skipped++;
      continue;
    }
    if (typeof p.color !== "string") {
      report.errors.push(`people[${i}] (id="${p.id}"): "color" must be a string.`);
      report.counts.people.skipped++;
      continue;
    }
    personIdSet.add(p.id);
    personIdToName.set(p.id, p.name);
    importedPeople.push({ id: p.id, name: p.name, color: p.color });
    report.counts.people.imported++;
  }

  // --- Incomes (resolve categoryId) ---
  const importedIncomes: Transaction[] = [];
  const incomeIdSet = new Set<string>();
  let incomeSourceTotal = 0;
  for (let i = 0; i < incomesRaw.length; i++) {
    const inc = incomesRaw[i];
    if (inc == null || typeof inc !== "object") {
      report.errors.push(`incomes[${i}]: not an object.`);
      report.counts.incomes.skipped++;
      continue;
    }
    if (typeof inc.id !== "string" || inc.id === "") {
      report.errors.push(`incomes[${i}]: missing or invalid "id".`);
      report.counts.incomes.skipped++;
      continue;
    }
    if (incomeIdSet.has(inc.id)) {
      report.errors.push(`incomes: duplicate id "${inc.id}".`);
      report.counts.incomes.conflicted++;
      continue;
    }
    if (typeof inc.amount !== "number" || isNaN(inc.amount)) {
      report.errors.push(`incomes[${i}] (id="${inc.id}"): "amount" must be a number.`);
      report.counts.incomes.skipped++;
      continue;
    }
    if (inc.amount < 0) {
      report.errors.push(`incomes[${i}] (id="${inc.id}"): "amount" must not be negative.`);
      report.counts.incomes.skipped++;
      continue;
    }
    if (!isValidDate(inc.date)) {
      report.errors.push(`incomes[${i}] (id="${inc.id}"): "date" must be a valid YYYY-MM-DD date.`);
      report.counts.incomes.skipped++;
      continue;
    }
    if (typeof inc.categoryId !== "string") {
      report.errors.push(`incomes[${i}] (id="${inc.id}"): missing "categoryId".`);
      report.counts.incomes.skipped++;
      continue;
    }
    if (!categoryIdSet.has(inc.categoryId)) {
      report.errors.push(
        `incomes[${i}] (id="${inc.id}"): categoryId "${inc.categoryId}" does not exist in categories.`,
      );
      report.counts.incomes.skipped++;
      continue;
    }
    if (typeof inc.note !== "string") {
      report.errors.push(`incomes[${i}] (id="${inc.id}"): "note" must be a string.`);
      report.counts.incomes.skipped++;
      continue;
    }
    incomeIdSet.add(inc.id);
    incomeSourceTotal += inc.amount;
    const catName = categoryIdToName.get(inc.categoryId) || "Other";
    importedIncomes.push({
      id: inc.id,
      mode: "income" as Mode,
      title: deriveTitle(inc.note, catName),
      amount: inc.amount,
      date: inc.date,
      category: catName,
      notes: inc.note,
      flowType: "received" as TransactionType,
      createdAt: Date.now(),
    });
    report.counts.incomes.imported++;
  }
  report.totals.incomes.source = incomeSourceTotal;

  // --- Debts (resolve personId) ---
  const importedDebts: Transaction[] = [];
  const debtIdSet = new Set<string>();
  let debtSourceTotal = 0;
  for (let i = 0; i < debtsRaw.length; i++) {
    const dbt = debtsRaw[i];
    if (dbt == null || typeof dbt !== "object") {
      report.errors.push(`debts[${i}]: not an object.`);
      report.counts.debts.skipped++;
      continue;
    }
    if (typeof dbt.id !== "string" || dbt.id === "") {
      report.errors.push(`debts[${i}]: missing or invalid "id".`);
      report.counts.debts.skipped++;
      continue;
    }
    if (debtIdSet.has(dbt.id)) {
      report.errors.push(`debts: duplicate id "${dbt.id}".`);
      report.counts.debts.conflicted++;
      continue;
    }
    if (typeof dbt.amount !== "number" || isNaN(dbt.amount)) {
      report.errors.push(`debts[${i}] (id="${dbt.id}"): "amount" must be a number.`);
      report.counts.debts.skipped++;
      continue;
    }
    if (dbt.amount < 0) {
      report.errors.push(`debts[${i}] (id="${dbt.id}"): "amount" must not be negative.`);
      report.counts.debts.skipped++;
      continue;
    }
    if (!isValidDate(dbt.date)) {
      report.errors.push(`debts[${i}] (id="${dbt.id}"): "date" must be a valid YYYY-MM-DD date.`);
      report.counts.debts.skipped++;
      continue;
    }
    if (typeof dbt.note !== "string") {
      report.errors.push(`debts[${i}] (id="${dbt.id}"): "note" must be a string.`);
      report.counts.debts.skipped++;
      continue;
    }
    if (typeof dbt.personId !== "string") {
      report.errors.push(`debts[${i}] (id="${dbt.id}"): missing "personId".`);
      report.counts.debts.skipped++;
      continue;
    }
    if (!personIdSet.has(dbt.personId)) {
      report.errors.push(
        `debts[${i}] (id="${dbt.id}"): personId "${dbt.personId}" does not exist in people.`,
      );
      report.counts.debts.skipped++;
      continue;
    }
    debtIdSet.add(dbt.id);
    debtSourceTotal += dbt.amount;
    const personName = personIdToName.get(dbt.personId) || "Unknown";
    importedDebts.push({
      id: dbt.id,
      mode: "debt" as Mode,
      title: deriveTitle(dbt.note, personName),
      amount: dbt.amount,
      date: dbt.date,
      category: "Friends & Family",
      counterparty: personName,
      notes: dbt.note,
      flowType: "received" as TransactionType,
      isSettled: false,
      createdAt: Date.now(),
    });
    report.counts.debts.imported++;
  }
  report.totals.debts.source = debtSourceTotal;

  const allTx = [...importedIncomes, ...importedDebts];
  report.totals.incomes.destination = importedIncomes.reduce((s, t) => s + t.amount, 0);
  report.totals.debts.destination = importedDebts.reduce((s, t) => s + t.amount, 0);

  const hasFailures =
    report.counts.incomes.skipped > 0 ||
    report.counts.categories.skipped > 0 ||
    report.counts.debts.skipped > 0 ||
    report.counts.people.skipped > 0 ||
    report.counts.incomes.conflicted > 0 ||
    report.counts.categories.conflicted > 0 ||
    report.counts.debts.conflicted > 0 ||
    report.counts.people.conflicted > 0;

  if (report.errors.length > 0 && hasFailures) {
    report.status = "PARTIAL";
    report.message =
      `Imported ${report.counts.incomes.imported} incomes, ${report.counts.categories.imported} categories, ` +
      `${report.counts.debts.imported} debts, ${report.counts.people.imported} people. ` +
      `${report.errors.length} record(s) were skipped due to validation errors. ` +
      `Previous data was replaced.`;
  } else {
    report.status = "SUCCESS";
    report.message =
      `Imported ${report.counts.incomes.imported} incomes, ${report.counts.categories.imported} categories, ` +
      `${report.counts.debts.imported} debts, and ${report.counts.people.imported} people. ` +
      `Previous data was replaced.`;
  }
  return { report, transactions: allTx, categories: importedCategories };
}

// ---- Format B: legacy { incomes: [...] } ----
function importIncomesOnly(parsed: any): ImportResult {
  const report: ImportReport = { ...emptyReport("SUCCESS", ""), format: "incomes-only" };
  const PALETTE = [
    "#3b82f6",
    "#10b981",
    "#8b5cf6",
    "#f59e0b",
    "#06b6d4",
    "#ec4899",
    "#ef4444",
    "#6366f1",
    "#14b8a6",
    "#f97316",
    "#0ea5e9",
    "#84cc16",
    "#a855f7",
    "#eab308",
  ];

  const incomesRaw: any[] = Array.isArray(parsed.incomes) ? parsed.incomes : [];
  report.counts.incomes.source = incomesRaw.length;

  const orderedCategoryIds: string[] = [];
  const seenCategoryIds = new Set<string>();
  incomesRaw.forEach((inc: any) => {
    const cid = String(inc?.categoryId ?? "uncategorized");
    if (!seenCategoryIds.has(cid)) {
      seenCategoryIds.add(cid);
      orderedCategoryIds.push(cid);
    }
  });

  const importedCategories: Category[] = [];
  const categoryIdToName = new Map<string, string>();
  const usedNames = new Set<string>();
  orderedCategoryIds.forEach((cid, idx) => {
    const short = cid.length > 8 ? cid.substring(0, 8) : cid;
    const baseName = `Imported ${short}`;
    let finalName = baseName;
    let suffix = 2;
    while (usedNames.has(finalName.toLowerCase())) {
      finalName = `${baseName} ${suffix}`;
      suffix++;
    }
    usedNames.add(finalName.toLowerCase());
    importedCategories.push({
      id: cid,
      name: finalName,
      color: PALETTE[idx % PALETTE.length] || "#6b7280",
      mode: "income",
    });
    categoryIdToName.set(cid, finalName);
    report.counts.categories.imported++;
  });
  report.counts.categories.source = importedCategories.length;

  const importedIncomes: Transaction[] = [];
  const incomeIdSet = new Set<string>();
  let incomeSourceTotal = 0;
  for (let i = 0; i < incomesRaw.length; i++) {
    const inc = incomesRaw[i];
    if (inc == null || typeof inc !== "object") {
      report.errors.push(`incomes[${i}]: not an object.`);
      report.counts.incomes.skipped++;
      continue;
    }
    if (typeof inc.amount !== "number" || isNaN(inc.amount)) {
      report.errors.push(`incomes[${i}]: "amount" must be a number.`);
      report.counts.incomes.skipped++;
      continue;
    }
    if (inc.amount < 0) {
      report.errors.push(`incomes[${i}]: "amount" must not be negative.`);
      report.counts.incomes.skipped++;
      continue;
    }
    const dateStr =
      typeof inc.date === "string" && isValidDate(inc.date)
        ? inc.date
        : new Date().toISOString().split("T")[0]!;
    if (typeof inc.date === "string" && !isValidDate(inc.date)) {
      report.warnings.push(`incomes[${i}]: invalid date "${inc.date}" defaulted to today.`);
    }
    const note = typeof inc.note === "string" ? inc.note : "";
    const id =
      typeof inc.id === "string" && inc.id !== ""
        ? inc.id
        : `tx-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    if (incomeIdSet.has(id)) {
      report.errors.push(`incomes: duplicate id "${id}".`);
      report.counts.incomes.conflicted++;
      continue;
    }
    incomeIdSet.add(id);
    incomeSourceTotal += inc.amount;
    const cid = String(inc.categoryId ?? "uncategorized");
    const catName = categoryIdToName.get(cid) || "Other";
    importedIncomes.push({
      id,
      mode: "income" as Mode,
      title: deriveTitle(note, catName),
      amount: inc.amount,
      date: dateStr,
      category: catName,
      notes: note || undefined,
      flowType: "received" as TransactionType,
      createdAt: Date.now(),
    });
    report.counts.incomes.imported++;
  }
  report.totals.incomes.source = incomeSourceTotal;
  report.totals.incomes.destination = importedIncomes.reduce((s, t) => s + t.amount, 0);

  if (report.counts.incomes.skipped > 0 || report.counts.incomes.conflicted > 0) {
    report.status = "PARTIAL";
    report.message =
      `Imported ${report.counts.incomes.imported} incomes (legacy format). ` +
      `${report.counts.incomes.skipped + report.counts.incomes.conflicted} record(s) skipped. ` +
      `Previous data was replaced.`;
  } else {
    report.status = "SUCCESS";
    report.message =
      `Imported ${report.counts.incomes.imported} incomes (legacy format). ` +
      `Previous data was replaced.`;
  }
  return { report, transactions: importedIncomes, categories: importedCategories };
}

// ---- Format C: full app backup ----
function importFullBackup(parsed: any): ImportResult {
  const report: ImportReport = { ...emptyReport("SUCCESS", ""), format: "full-backup" };
  const txs: any[] = Array.isArray(parsed.transactions) ? parsed.transactions : [];
  const cats: any[] = Array.isArray(parsed.categories) ? parsed.categories : [];
  const invs: any[] = Array.isArray(parsed.investments) ? parsed.investments : [];
  const wCats: any[] = Array.isArray(parsed.wealthCategories) ? parsed.wealthCategories : [];
  const wItems: any[] = Array.isArray(parsed.wealthItems) ? parsed.wealthItems : [];
  const emisRaw: any[] = Array.isArray(parsed.emis) ? parsed.emis : [];
  const purs: any[] = Array.isArray(parsed.purchases) ? parsed.purchases : [];
  const exps: any[] = Array.isArray(parsed.expenses) ? parsed.expenses : [];
  const setsRaw: any[] = Array.isArray(parsed.settlements) ? parsed.settlements : [];
  report.counts.incomes.source = txs.length;
  report.counts.categories.source = cats.length;
  report.counts.incomes.imported = txs.length;
  report.counts.categories.imported = cats.length;

  const total = txs.reduce((s, t) => s + (typeof t.amount === "number" ? t.amount : 0), 0);
  report.totals.incomes.source = total;
  report.totals.incomes.destination = total;

  const investments: Investment[] = invs.map((inv: any) => ({
    id: String(inv.id ?? `inv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
    name: String(inv.name ?? "Untitled Investment"),
    type: String(inv.type ?? "Other"),
    initialValue: Number(inv.initialValue ?? 0),
    currentValue: Number(inv.currentValue ?? inv.initialValue ?? 0),
    color: String(inv.color ?? "#8b5cf6"),
    createdAt: Number(inv.createdAt ?? Date.now()),
    contributions: Array.isArray(inv.contributions)
      ? inv.contributions.map((c: any): InvestmentContribution => ({
          id: String(c.id ?? `ic-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
          amount: Number(c.amount ?? 0),
          date: String(c.date ?? new Date().toISOString().split("T")[0]),
          note: c.note,
          createdAt: Number(c.createdAt ?? Date.now()),
        }))
      : [],
    returns: Array.isArray(inv.returns)
      ? inv.returns.map((r: any): InvestmentContribution => ({
          id: String(r.id ?? `ir-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
          amount: Number(r.amount ?? 0),
          date: String(r.date ?? new Date().toISOString().split("T")[0]),
          note: r.note,
          createdAt: Number(r.createdAt ?? Date.now()),
        }))
      : [],
  }));

  const wealthCategories: WealthCategory[] = wCats.map((c: any) => ({
    id: String(c.id ?? `wc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
    name: String(c.name ?? "Category"),
    color: String(c.color ?? "#6b7280"),
    iconName: c.iconName,
  }));
  const wealthItems: WealthItem[] = wItems.map((i: any) => ({
    id: String(i.id ?? `wi-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
    name: String(i.name ?? "Asset"),
    categoryId: String(i.categoryId ?? ""),
    amount: Number(i.amount ?? 0),
    note: i.note,
    color: String(i.color ?? "#6b7280"),
    createdAt: Number(i.createdAt ?? Date.now()),
  }));
  const emis: EMI[] = emisRaw.map((e: any) => ({
    id: String(e.id ?? `emi-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
    name: String(e.name ?? "EMI"),
    totalAmount: Number(e.totalAmount ?? 0),
    monthlyAmount: Number(e.monthlyAmount ?? 0),
    interestRate: Number(e.interestRate ?? 0),
    startDate: String(e.startDate ?? new Date().toISOString().split("T")[0]),
    endDate: String(e.endDate ?? new Date().toISOString().split("T")[0]),
    category: e.category,
    note: e.note,
    color: String(e.color ?? "#14b8a6"),
    createdAt: Number(e.createdAt ?? Date.now()),
    paidCount: typeof e.paidCount === "number" && !isNaN(e.paidCount) ? e.paidCount : undefined,
  }));
  const purchases: Purchase[] = purs.map((p: any) => ({
    id: String(p.id ?? `pur-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
    name: String(p.name ?? "Purchase"),
    amount: Number(p.amount ?? 0),
    date: String(p.date ?? new Date().toISOString().split("T")[0]),
    category: p.category,
    note: p.note,
    color: String(p.color ?? "#ec4899"),
    createdAt: Number(p.createdAt ?? Date.now()),
  }));
  const expenses: Expense[] = exps.map((e: any) => ({
    id: String(e.id ?? `exp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
    name: String(e.name ?? "Expense"),
    amount: Number(e.amount ?? 0),
    date: String(e.date ?? new Date().toISOString().split("T")[0]),
    category: e.category,
    note: e.note,
    color: String(e.color ?? "#f97316"),
    createdAt: Number(e.createdAt ?? Date.now()),
  }));
  const settlements: Settlement[] = setsRaw.map((s: any) => ({
    id: String(s.id ?? `set-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
    transactionId: String(s.transactionId ?? ""),
    amount: Number(s.amount ?? 0),
    date: String(s.date ?? new Date().toISOString().split("T")[0]),
    note: s.note,
    createdAt: Number(s.createdAt ?? Date.now()),
  }));

  report.status = "SUCCESS";
  report.message =
    `Restored full backup: ${txs.length} transactions, ${cats.length} categories, ${invs.length} investments, ` +
    `${wealthItems.length} wealth items, ${emis.length} EMIs, ${purchases.length} purchases, ${expenses.length} expenses, ${settlements.length} settlements. ` +
    `Previous data was replaced.`;
  return {
    report,
    transactions: txs as Transaction[],
    categories: cats as Category[],
    investments,
    wealthCategories,
    wealthItems,
    emis,
    purchases,
    expenses,
    settlements,
    currency: parsed.currency,
    monthlyIncomeGoal: parsed.monthlyIncomeGoal,
  };
}
