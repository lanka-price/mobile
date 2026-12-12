export function responsePreview(response: { [key: string]: unknown }): string {
  const text = response.content ?? response.formattedSummary ?? response.summary ?? response.explanation ?? response.message ?? response.questionText;
  return typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
}

export function uniqueLines(lines: string[]): string[] {
  const seen = new Set<string>();
  const kept: string[] = [];
  for (const line of lines) {
    const key = line.replace(/\s+/g, ' ').trim().toLocaleLowerCase('en');
    if (!key || seen.has(key)) continue;
    seen.add(key);
    kept.push(line.trim());
  }
  return kept;
}
