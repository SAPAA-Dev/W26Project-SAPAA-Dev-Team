// Canvas and MapLibre need colour values because they do not resolve CSS variables.
export function readCssColor(variable: `--${string}`): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  if (!value) throw new Error(`Missing colour token: ${variable}`);
  return value;
}
