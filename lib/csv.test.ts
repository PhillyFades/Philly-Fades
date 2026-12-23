import assert from "node:assert/strict";
import test from "node:test";
import { csvCell, csvFile } from "./admin/csv";

test("csvCell quotes, doubles quotes and defuses formulas", () => {
  assert.equal(csvCell('Ana "AJ" Ruiz'), '"Ana ""AJ"" Ruiz"');
  assert.equal(csvCell("=HYPERLINK(1)"), `"'=HYPERLINK(1)"`);
  assert.equal(csvCell("+1 215"), `"'+1 215"`);
  assert.equal(csvCell(null), '""');
  assert.equal(csvCell(3), '"3"');
});

test("csvFile joins a header and rows with CRLF", () => {
  assert.equal(csvFile(["Name", "Visits"], [["Ana", 2]]), '"Name","Visits"\r\n"Ana","2"');
});
