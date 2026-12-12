export function clipExcerpt(text: string, max = 140): string {
  const clean = text.replace(/https?:\/\/\S+/gi, '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (/^column \d+\b/i.test(clean) || /detected table/i.test(clean)) return '';
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

export function usableTable(headers: string[]): boolean {
  if (headers.length === 0) return false;
  return !headers.some((header) => /^column \d+$/i.test(header.trim()) || /detected table/i.test(header));
}
