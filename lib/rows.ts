const missingColumn = /could not find the '([^']+)' column|column "([^"]+)" of relation/i;

export function missingColumnName(message: string) {
  const match = missingColumn.exec(message);
  return match?.[1] || match?.[2] || null;
}
