export function isTransparentColor(value: string | undefined): boolean {
  if (!value) return true;
  const normalized = value.trim().toLowerCase();
  if (normalized === "transparent" || normalized === "none") return true;

  const functional = normalized.match(/^(?:rgba|hsla|lab|lch|oklab|oklch|color)\(([^)]+)\)$/);
  if (!functional || !functional[1]) return false;

  const parts = functional[1].split(/[,/]/).map((part) => part.trim());
  if (parts.length >= 4) {
    const alpha = Number.parseFloat(parts[3] ?? "1");
    return Number.isFinite(alpha) && alpha === 0;
  }
  return false;
}

export function hasVisibleBackground(value: string | undefined): boolean {
  return !isTransparentColor(value);
}
