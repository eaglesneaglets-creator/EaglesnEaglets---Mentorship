/** Spreadsheets run cells starting with these as formulas, so they are neutralised. */
const FORMULA_START = /^[=+\-@\t\r]/;

function cell(value) {
  let text = String(value ?? '');
  if (typeof value !== 'number' && FORMULA_START.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function toCSV(headers, rows) {
  return [headers, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
}

export function downloadCSV(name, headers, rows) {
  // The byte order mark makes Excel read accented names correctly.
  const blob = new Blob(['\uFEFF', toCSV(headers, rows)], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Collect every page. `fetchPage(page)` resolves to `{ rows, totalPages }`. */
export async function fetchAllPages(fetchPage) {
  const all = [];
  let totalPages = 1;
  for (let page = 1; page <= totalPages; page += 1) {
    const result = await fetchPage(page);
    all.push(...result.rows);
    totalPages = result.totalPages ?? 1;
  }
  return all;
}
