export function neutralizeCsvFormula(text: string): string {
  // A leading apostrophe keeps spreadsheet apps from evaluating the cell.
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}
