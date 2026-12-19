/** Quotes every cell and defuses text a spreadsheet would run as a formula. */
export const toCsv = (rows: (string | number)[][]) =>
  rows
    .map((r) => r.map((c) => `"${(typeof c === 'string' && /^[=+\-@\t\r]/.test(c) ? `'${c}` : String(c)).replace(/"/g, '""')}"`).join(','))
    .join('\r\n');

export function downloadCsv(name: string, rows: (string | number)[][]) {
  // The BOM makes Excel read accented names as UTF-8.
  const url = URL.createObjectURL(new Blob(['\uFEFF' + toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
