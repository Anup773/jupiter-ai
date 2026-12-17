import ExcelJS from "exceljs";
import { Readable } from "node:stream";

export type CellScalar = string | number | boolean | null;
export type ParsedRow = { rowNumber: number; data: Record<string, CellScalar> };
export type ParsedSheet = { name: string; headers: string[]; rows: ParsedRow[] };

export const MAX_ROWS_PER_FILE = 20000;

function toScalar(value: ExcelJS.CellValue | undefined): CellScalar {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") {
    const t = value.trim();
    return t === "" ? null : t;
  }
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    if ("richText" in value) return toScalar(value.richText.map((r) => r.text).join(""));
    if ("formula" in value || "sharedFormula" in value) return toScalar((value as { result?: ExcelJS.CellValue }).result);
    if ("hyperlink" in value) return toScalar(value.text as ExcelJS.CellValue);
    if ("error" in value) return String(value.error);
  }
  return String(value);
}

function sheetToRows(sheet: ExcelJS.Worksheet, name: string): ParsedSheet {
  let headers: string[] = [];
  const rows: ParsedRow[] = [];

  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    const values = (row.values as ExcelJS.CellValue[]).slice(1); // exceljs rows are 1-indexed
    if (headers.length === 0) {
      const seen = new Map<string, number>();
      headers = values.map((v, i) => {
        const base = String(toScalar(v) ?? `Column ${i + 1}`);
        const count = (seen.get(base) ?? 0) + 1;
        seen.set(base, count);
        return count === 1 ? base : `${base}_${count}`;
      });
      return;
    }
    const data: Record<string, CellScalar> = {};
    let hasValue = false;
    headers.forEach((h, i) => {
      const v = toScalar(values[i]);
      data[h] = v;
      if (v !== null) hasValue = true;
    });
    if (hasValue) rows.push({ rowNumber, data });
  });

  return { name, headers, rows };
}

export async function parseUpload(bytes: Uint8Array, fileType: "xlsx" | "csv"): Promise<ParsedSheet[]> {
  const workbook = new ExcelJS.Workbook();
  const sheets: ParsedSheet[] = [];

  try {
    if (fileType === "xlsx") {
      await workbook.xlsx.load(bytes as unknown as ExcelJS.Buffer);
      workbook.eachSheet((ws) => {
        if (ws.state === "visible") sheets.push(sheetToRows(ws, ws.name));
      });
    } else {
      let data = bytes;
      if (data[0] === 0xef && data[1] === 0xbb && data[2] === 0xbf) data = data.slice(3); // strip UTF-8 BOM
      const ws = await workbook.csv.read(Readable.from(Buffer.from(data)));
      sheets.push(sheetToRows(ws, "CSV"));
    }
  } catch {
    throw new Error(
      `The file could not be read as a valid .${fileType} file. Open it in Excel, save it again as .${fileType}, and retry.`
    );
  }

  const total = sheets.reduce((n, s) => n + s.rows.length, 0);
  if (total === 0) throw new Error("The file has no data rows. The first non-empty row must contain column headings.");
  if (total > MAX_ROWS_PER_FILE) throw new Error(`The file has ${total} rows; the limit per upload is ${MAX_ROWS_PER_FILE}. Split it into smaller files.`);
  return sheets.filter((s) => s.rows.length > 0);
}