export type FindingSeverity = "high" | "medium" | "low";

export type FindingType =
  | "DUPLICATE_INVOICE"
  | "RATE_OVERCHARGE"
  | "UNAUTHORIZED_FEE"
  | "MATH_MISMATCH"
  | "PAYOUT_VARIANCE";

export interface ContractRuleSet {
  name: string;
  /** Map of SKU / serviceCode / lane -> max contracted unit rate in USD */
  maxUnitRates: Record<string, number>;
  /** Fee codes permitted on invoices (empty array = allow all unless blocked) */
  allowedFeeCodes: string[];
  /** Explicitly disallowed surcharge/fee codes */
  blockedFeeCodes: string[];
  /** Maximum processor fee in basis points (e.g. 290 = 2.90%) */
  maxFeeBps: number;
  /** Rounding tolerance in cents */
  toleranceCents: number;
}

export interface NormalizedLedgerRow {
  rowIndex: number;
  invoiceId: string;
  vendor: string;
  serviceCode: string;
  quantity: number;
  unitPriceCents: number;
  feeCode: string;
  feeCents: number;
  taxCents: number;
  billedTotalCents: number;
  grossCents: number | null;
  processorFeeCents: number | null;
  netPayoutCents: number | null;
}

export interface AuditFinding {
  rowIndex: number;
  invoiceId: string;
  vendor: string;
  serviceCode: string;
  type: FindingType;
  severity: FindingSeverity;
  expectedCents: number;
  billedCents: number;
  overchargeCents: number;
  reason: string;
}

export interface AuditResult {
  ruleName: string;
  totalRows: number;
  totalBilledCents: number;
  totalExpectedCents: number;
  recoverableCents: number;
  varianceRatePct: number;
  countsByType: Record<FindingType, number>;
  findings: AuditFinding[];
}

export const DEFAULT_RULE_SET: ContractRuleSet = {
  name: "Standard Carrier & Merchant Contract",
  maxUnitRates: {
    "GROUND-Z2": 14.5,
    "GROUND-Z4": 18.25,
    "AIR-2DAY": 32.0,
    "FULFILL-PICK": 2.4,
  },
  allowedFeeCodes: ["BASE", "FUEL_STD", "INSURANCE"],
  blockedFeeCodes: ["RESI_UNAPPROVED", "PEAK_MANUAL", "DIM_PENALTY", "ADDR_CORR"],
  maxFeeBps: 290,
  toleranceCents: 2,
};

/**
 * Sample fixture explicitly offered in UI for users testing the parser before uploading their own file.
 */
export const SAMPLE_TEST_CSV = `invoice_id,vendor,service_code,quantity,unit_price,fee_code,fee_amount,tax_amount,billed_total,gross_amount,processor_fee,net_payout
INV-4019,Apex Freight,GROUND-Z2,4,14.50,BASE,0.00,4.64,62.64,,,
INV-4020,Apex Freight,GROUND-Z4,3,21.00,FUEL_STD,4.50,5.40,72.90,,,
INV-4021,Apex Freight,AIR-2DAY,2,32.00,DIM_PENALTY,18.50,6.60,89.10,,,
INV-4020,Apex Freight,GROUND-Z4,3,21.00,FUEL_STD,4.50,5.40,72.90,,,
INV-4022,Metro Pack,FULFILL-PICK,100,2.40,BASE,0.00,19.20,275.00,,,
SET-9001,CardGateway,MERCHANT-BATCH,1,0.00,BASE,0.00,0.00,0.00,1000.00,42.50,948.00`;

function toCents(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.round(raw * 100);
  }
  if (typeof raw === "string") {
    const cleaned = raw.replace(/[$,\s]/g, "").trim();
    if (!cleaned) return 0;
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      return Math.round(parsed * 100);
    }
  }
  return 0;
}

function toOptionalCents(raw: unknown): number | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === "string" && raw.trim() === "") return null;
  const cleaned = String(raw).replace(/[$,\s]/g, "").trim();
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : null;
}

function toPositiveQty(raw: unknown): number {
  const num = Number(String(raw ?? "1").replace(/[,\s]/g, ""));
  return Number.isFinite(num) && num > 0 ? num : 1;
}

export function parseCsvRows(csvText: string): Record<string, string>[] {
  const lines: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  const normalized = csvText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!normalized) return [];

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentField.trim());
      currentField = "";
    } else if (ch === "\n") {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell !== "")) {
        lines.push(currentRow);
      }
      currentRow = [];
      currentField = "";
    } else {
      currentField += ch;
    }
  }

  currentRow.push(currentField.trim());
  if (currentRow.some((cell) => cell !== "")) {
    lines.push(currentRow);
  }

  if (lines.length < 2) {
    throw new Error("CSV must include a header row and at least one data row.");
  }

  const headers = lines[0].map((h) =>
    h
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
  );

  return lines.slice(1).map((cells) => {
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      if (header) {
        record[header] = cells[idx] ?? "";
      }
    });
    return record;
  });
}

function pickField(row: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    if (key in row && row[key] !== undefined && row[key] !== "") {
      return row[key];
    }
  }
  return undefined;
}

export function normalizeRows(rawRows: Record<string, unknown>[]): NormalizedLedgerRow[] {
  return rawRows.map((raw, idx) => {
    const lowerMap: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(raw)) {
      lowerMap[
        k
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_")
          .replace(/^_+|_+$/g, "")
      ] = v;
    }

    const invoiceId = String(
      pickField(lowerMap, ["invoice_id", "invoice_no", "invoice", "inv_id", "reference_id", "id"]) ??
        `ROW-${idx + 1}`
    ).trim();

    const vendor = String(
      pickField(lowerMap, ["vendor", "carrier", "supplier", "provider", "merchant"]) ??
        "Unspecified"
    ).trim();

    const serviceCode = String(
      pickField(lowerMap, ["service_code", "sku", "lane", "rate_code", "item"]) ??
        "STANDARD"
    )
      .trim()
      .toUpperCase();

    const feeCode = String(
      pickField(lowerMap, ["fee_code", "surcharge_code", "charge_type", "fee_type"]) ??
        "BASE"
    )
      .trim()
      .toUpperCase();

    const quantity = toPositiveQty(pickField(lowerMap, ["quantity", "qty", "units", "count"]));
    const unitPriceCents = toCents(
      pickField(lowerMap, ["unit_price", "rate", "unit_rate", "price"])
    );
    const feeCents = toCents(
      pickField(lowerMap, ["fee_amount", "surcharge", "fee", "extra_fee"])
    );
    const taxCents = toCents(pickField(lowerMap, ["tax_amount", "tax", "vat"]));
    const billedTotalCents = toCents(
      pickField(lowerMap, ["billed_total", "total", "billed_amount", "amount"])
    );

    return {
      rowIndex: idx + 1,
      invoiceId,
      vendor,
      serviceCode,
      quantity,
      unitPriceCents,
      feeCode,
      feeCents,
      taxCents,
      billedTotalCents,
      grossCents: toOptionalCents(pickField(lowerMap, ["gross_amount", "gross", "sales_gross"])),
      processorFeeCents: toOptionalCents(
        pickField(lowerMap, ["processor_fee", "gateway_fee", "mdr_fee"])
      ),
      netPayoutCents: toOptionalCents(
        pickField(lowerMap, ["net_payout", "net_amount", "payout", "settlement_net"])
      ),
    };
  });
}

export function runLedgerAudit(
  rawInput: string | Record<string, unknown>[],
  rules: ContractRuleSet = DEFAULT_RULE_SET,
  maxAllowedRows = 10000
): AuditResult {
  let rawRows: Record<string, unknown>[];
  if (typeof rawInput === "string") {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      throw new Error("Input data cannot be empty.");
    }
    if (trimmed.startsWith("[")) {
      const parsed = JSON.parse(trimmed);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error("JSON input must be a non-empty array of ledger objects.");
      }
      rawRows = parsed as Record<string, unknown>[];
    } else {
      rawRows = parseCsvRows(trimmed);
    }
  } else {
    rawRows = rawInput;
  }

  if (rawRows.length === 0) {
    throw new Error("At least one ledger row is required.");
  }
  if (rawRows.length > maxAllowedRows) {
    throw new Error(
      `Row count (${rawRows.length}) exceeds your plan limit of ${maxAllowedRows.toLocaleString()} rows per audit.`
    );
  }

  const rows = normalizeRows(rawRows);
  const findings: AuditFinding[] = [];
  const seenInvoices = new Map<string, number>();

  const normalizedRates: Record<string, number> = {};
  for (const [code, usd] of Object.entries(rules.maxUnitRates)) {
    normalizedRates[code.trim().toUpperCase()] = Math.round(usd * 100);
  }
  const blockedSet = new Set(rules.blockedFeeCodes.map((c) => c.trim().toUpperCase()));
  const allowedSet = new Set(rules.allowedFeeCodes.map((c) => c.trim().toUpperCase()));

  const countsByType: Record<FindingType, number> = {
    DUPLICATE_INVOICE: 0,
    RATE_OVERCHARGE: 0,
    UNAUTHORIZED_FEE: 0,
    MATH_MISMATCH: 0,
    PAYOUT_VARIANCE: 0,
  };

  let totalBilledCents = 0;
  let recoverableCents = 0;

  for (const row of rows) {
    totalBilledCents += row.billedTotalCents > 0 ? row.billedTotalCents : row.grossCents ?? 0;

    // 1. Duplicate invoice detection
    const dedupeKey = `${row.vendor.toUpperCase()}::${row.invoiceId.toUpperCase()}`;
    const firstSeen = seenInvoices.get(dedupeKey);
    if (firstSeen !== undefined) {
      const overcharge = row.billedTotalCents > 0 ? row.billedTotalCents : Math.round(row.quantity * row.unitPriceCents);
      countsByType.DUPLICATE_INVOICE++;
      recoverableCents += overcharge;
      findings.push({
        rowIndex: row.rowIndex,
        invoiceId: row.invoiceId,
        vendor: row.vendor,
        serviceCode: row.serviceCode,
        type: "DUPLICATE_INVOICE",
        severity: "high",
        expectedCents: 0,
        billedCents: overcharge,
        overchargeCents: overcharge,
        reason: `Duplicate invoice for ${row.vendor}; already billed on row #${firstSeen}.`,
      });
      continue;
    }
    seenInvoices.set(dedupeKey, row.rowIndex);

    // 2. Contract unit rate overcharge
    const contractedUnitCents = normalizedRates[row.serviceCode];
    if (
      contractedUnitCents !== undefined &&
      row.unitPriceCents > contractedUnitCents + rules.toleranceCents
    ) {
      const expectedLine = Math.round(row.quantity * contractedUnitCents);
      const billedLine = Math.round(row.quantity * row.unitPriceCents);
      const overcharge = Math.max(0, billedLine - expectedLine);
      if (overcharge > 0) {
        countsByType.RATE_OVERCHARGE++;
        recoverableCents += overcharge;
        findings.push({
          rowIndex: row.rowIndex,
          invoiceId: row.invoiceId,
          vendor: row.vendor,
          serviceCode: row.serviceCode,
          type: "RATE_OVERCHARGE",
          severity: overcharge >= 1000 ? "high" : "medium",
          expectedCents: expectedLine,
          billedCents: billedLine,
          overchargeCents: overcharge,
          reason: `Billed unit rate $${(row.unitPriceCents / 100).toFixed(2)} exceeds contracted max $${(contractedUnitCents / 100).toFixed(2)} across ${row.quantity} units.`,
        });
      }
    }

    // 3. Unauthorized fee / surcharge detection
    const isBlocked = blockedSet.has(row.feeCode);
    const isNotAllowed =
      allowedSet.size > 0 && row.feeCode !== "" && !allowedSet.has(row.feeCode);
    if (row.feeCents > 0 && (isBlocked || isNotAllowed)) {
      countsByType.UNAUTHORIZED_FEE++;
      recoverableCents += row.feeCents;
      findings.push({
        rowIndex: row.rowIndex,
        invoiceId: row.invoiceId,
        vendor: row.vendor,
        serviceCode: row.serviceCode,
        type: "UNAUTHORIZED_FEE",
        severity: "high",
        expectedCents: 0,
        billedCents: row.feeCents,
        overchargeCents: row.feeCents,
        reason: `Unapproved surcharge code "${row.feeCode}" is excluded from "${rules.name}".`,
      });
    }

    // 4. Invoice math integrity check
    const expectedInvoiceTotal =
      Math.round(row.quantity * row.unitPriceCents) + row.feeCents + row.taxCents;
    if (
      row.billedTotalCents > 0 &&
      Math.abs(row.billedTotalCents - expectedInvoiceTotal) > rules.toleranceCents
    ) {
      const diff = Math.max(0, row.billedTotalCents - expectedInvoiceTotal);
      if (diff > 0) {
        countsByType.MATH_MISMATCH++;
        recoverableCents += diff;
        findings.push({
          rowIndex: row.rowIndex,
          invoiceId: row.invoiceId,
          vendor: row.vendor,
          serviceCode: row.serviceCode,
          type: "MATH_MISMATCH",
          severity: "medium",
          expectedCents: expectedInvoiceTotal,
          billedCents: row.billedTotalCents,
          overchargeCents: diff,
          reason: `Line-item sum ($${(expectedInvoiceTotal / 100).toFixed(2)}) does not reconcile with billed total ($${(row.billedTotalCents / 100).toFixed(2)}).`,
        });
      }
    }

    // 5. Settlement gross-to-net payout variance
    if (
      row.grossCents !== null &&
      row.processorFeeCents !== null &&
      row.netPayoutCents !== null
    ) {
      const expectedNet = row.grossCents - row.processorFeeCents;
      const missingPayout = Math.max(0, expectedNet - row.netPayoutCents);
      const maxAllowedFee = Math.round((row.grossCents * rules.maxFeeBps) / 10000);
      const excessFee = Math.max(0, row.processorFeeCents - maxAllowedFee);

      if (missingPayout > rules.toleranceCents || excessFee > rules.toleranceCents) {
        const totalVariance = missingPayout + excessFee;
        countsByType.PAYOUT_VARIANCE++;
        recoverableCents += totalVariance;
        findings.push({
          rowIndex: row.rowIndex,
          invoiceId: row.invoiceId,
          vendor: row.vendor,
          serviceCode: row.serviceCode,
          type: "PAYOUT_VARIANCE",
          severity: "high",
          expectedCents: row.grossCents - Math.min(row.processorFeeCents, maxAllowedFee),
          billedCents: row.netPayoutCents,
          overchargeCents: totalVariance,
          reason: `Settlement discrepancy: $${(missingPayout / 100).toFixed(2)} net gap and $${(excessFee / 100).toFixed(2)} excess fee above ${(rules.maxFeeBps / 100).toFixed(2)}% cap.`,
        });
      }
    }
  }

  const totalExpectedCents = Math.max(0, totalBilledCents - recoverableCents);
  const varianceRatePct =
    totalBilledCents > 0
      ? Number(((recoverableCents / totalBilledCents) * 100).toFixed(2))
      : 0;

  return {
    ruleName: rules.name,
    totalRows: rows.length,
    totalBilledCents,
    totalExpectedCents,
    recoverableCents,
    varianceRatePct,
    countsByType,
    findings,
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  // Protect spreadsheets from formula injection (=, +, -, @, tab, CR)
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function generateDisputeCsv(result: AuditResult): string {
  const header = [
    "row_index",
    "invoice_id",
    "vendor",
    "service_code",
    "discrepancy_type",
    "severity",
    "expected_usd",
    "billed_usd",
    "recoverable_usd",
    "reason",
  ].join(",");

  const rows = result.findings.map((f) =>
    [
      f.rowIndex,
      f.invoiceId,
      f.vendor,
      f.serviceCode,
      f.type,
      f.severity,
      (f.expectedCents / 100).toFixed(2),
      (f.billedCents / 100).toFixed(2),
      (f.overchargeCents / 100).toFixed(2),
      f.reason,
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  return [header, ...rows].join("\n");
}
