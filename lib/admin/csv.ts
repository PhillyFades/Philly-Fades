// One CSV cell, quoted. A leading = + - @ tab or CR gets a ' so spreadsheet apps don't run it as a formula.
export function csvCell(value: unknown) {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function csvFile(columns: readonly string[], rows: readonly (readonly unknown[])[]) {
  return [columns, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}
