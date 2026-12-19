/**
 * Reads an agent answer as the blocks a phone can lay out well: the direct answer, then sections
 * made of a heading and list lines, then a closing question. The agent writes plain text with one
 * line per point, so anything that does not match stays an ordinary paragraph.
 */
export type AnswerItem = { kind: 'bullet' | 'step'; number?: number; text: string };

export type AnswerPart =
  | { kind: 'paragraph'; text: string }
  | { kind: 'section'; title: string; paragraphs: string[]; items: AnswerItem[] }
  | { kind: 'followUp'; text: string };

const LIST_LINE = /^(?:([•·▪*])|(-)|(\d{1,2})[.)])\s+(.+)$/;
const SENTENCE_END = /[.!?…।।]$/u;
const SENTENCE_BREAK = /[.!?…।।]\s+\S/u;

function listLine(line: string): AnswerItem | undefined {
  const match = LIST_LINE.exec(line);
  if (!match) return undefined;
  const text = match[4].trim();
  if (!text) return undefined;
  return match[3] === undefined
    ? { kind: 'bullet', text }
    : { kind: 'step', number: Number(match[3]), text };
}

/** A short line that ends without a sentence and is followed by list lines: a heading. */
function looksLikeHeading(line: string): boolean {
  return [...line].length <= 80 && !SENTENCE_END.test(line) && !SENTENCE_BREAK.test(line);
}

/** Sinhala and Tamil letters stack higher than Latin text, so those lines get more room. */
export function isLocalScript(text: string): boolean {
  return /[\u0D80-\u0DFF\u0B80-\u0BFF]/u.test(text);
}

export function parseAnswer(content: string): AnswerPart[] {
  const lines = content.split('\n').map((line) => line.trim()).filter(Boolean);
  const parts: AnswerPart[] = [];
  let section: Extract<AnswerPart, { kind: 'section' }> | undefined;
  const closeSection = () => {
    if (section) parts.push(section);
    section = undefined;
  };

  lines.forEach((line, index) => {
    const item = listLine(line);
    if (item) {
      if (!section) section = { kind: 'section', title: '', paragraphs: [], items: [] };
      section.items.push(item);
      return;
    }
    if (lines[index + 1] !== undefined && listLine(lines[index + 1]) && looksLikeHeading(line)) {
      closeSection();
      section = { kind: 'section', title: line, paragraphs: [], items: [] };
      return;
    }
    if (section && section.items.length === 0) {
      section.paragraphs.push(line);
      return;
    }
    closeSection();
    // A question that closes an answer with sections is the agent's offer of a next step.
    if (index === lines.length - 1 && /\?\s*$/u.test(line) && parts.some((part) => part.kind === 'section')) {
      parts.push({ kind: 'followUp', text: line });
    } else {
      parts.push({ kind: 'paragraph', text: line });
    }
  });
  closeSection();
  return parts;
}
