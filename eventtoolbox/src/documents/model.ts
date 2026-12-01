/** Structured document model rendered to HTML, PDF, printable HTML and CSV. */
export type Block =
  | { type: 'p'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'checklist'; items: string[] }
  | { type: 'table'; head: string[]; rows: string[][] }
  | { type: 'note'; tone: 'info' | 'warning'; text: string }
  | { type: 'fields'; rows: [string, string][] };

export interface DocSection {
  id: string;
  heading: string;
  blocks: Block[];
  /** Some details were not available and appear as placeholders. */
  needsInput: boolean;
  /** Must be reviewed by a competent/qualified person before use. */
  needsReview: boolean;
  /** User-edited replacement text (plain text, paragraphs split on blank lines). */
  override?: string;
}

export interface DocMeta {
  title: string;
  subtitle?: string;
  eventName: string;
  company: string;
  preparedBy: string;
  approvedBy: string;
  version: string;
  revisionDate: string;
  brandColour: string;
  logoDataUrl?: string;
  disclaimer: string;
}

export interface GeneratedDoc {
  id: string; // template id
  meta: DocMeta;
  sections: DocSection[];
}

export const PLACEHOLDER_PREFIX = '[To be completed:';

export function isPlaceholder(s: string): boolean {
  return s.includes(PLACEHOLDER_PREFIX);
}

/** Effective blocks for a section after applying a user override. */
export function sectionBlocks(s: DocSection): Block[] {
  if (s.override === undefined || s.override === null) return s.blocks;
  return s.override
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((text) => {
      const lines = text.split('\n');
      if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) return { type: 'list', items: lines.map((l) => l.replace(/^\s*[-*•]\s+/, '')) } as Block;
      if (lines.every((l) => /^\s*\[\s?\]\s+/.test(l))) return { type: 'checklist', items: lines.map((l) => l.replace(/^\s*\[\s?\]\s+/, '')) } as Block;
      return { type: 'p', text } as Block;
    });
}

/** Plain-text rendering of blocks, used to seed the section editor. */
export function blocksToText(blocks: Block[]): string {
  return blocks
    .map((b) => {
      switch (b.type) {
        case 'p':
        case 'note':
          return b.text;
        case 'list':
          return b.items.map((i) => `- ${i}`).join('\n');
        case 'checklist':
          return b.items.map((i) => `[ ] ${i}`).join('\n');
        case 'fields':
          return b.rows.map(([k, v]) => `- ${k}: ${v}`).join('\n');
        case 'table':
          return [b.head.join(' | '), ...b.rows.map((r) => r.join(' | '))].map((l) => `- ${l}`).join('\n');
      }
    })
    .join('\n\n');
}

export function docIncomplete(doc: GeneratedDoc): { input: string[]; review: string[] } {
  const input: string[] = [];
  const review: string[] = [];
  for (const s of doc.sections) {
    const text = JSON.stringify(sectionBlocks(s));
    if (s.override === undefined ? s.needsInput : isPlaceholder(text)) input.push(s.heading);
    if (s.needsReview) review.push(s.heading);
  }
  return { input, review };
}
