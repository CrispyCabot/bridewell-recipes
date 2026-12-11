export function splitLines(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l !== '');
}

export function recipeSearchText(parts: string[]): string {
  return parts.join(' ').toLowerCase();
}
