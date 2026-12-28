type ExportFormat = "json" | "csv";

interface ExportOptions<T> {
  /** File name without its extension. */
  name: string;
  format: ExportFormat;
  data: T[];
  headers: string[];
  toRow: (item: T) => unknown[];
}

function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  // Spreadsheets run cells that start with these as formulas, and visitors write some of the text
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/** Downloads table data as a JSON or CSV file. */
export function exportData<T>({
  name,
  format,
  data,
  headers,
  toRow,
}: ExportOptions<T>): void {
  const content =
    format === "json"
      ? JSON.stringify(data, null, 2)
      : [headers, ...data.map(toRow)]
          .map((row) => row.map(csvCell).join(","))
          .join("\r\n");
  const type = format === "json" ? "application/json" : "text/csv";

  const url = URL.createObjectURL(
    new Blob([content], { type: `${type};charset=utf-8` }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}.${format}`;
  link.click();
  URL.revokeObjectURL(url);
}
