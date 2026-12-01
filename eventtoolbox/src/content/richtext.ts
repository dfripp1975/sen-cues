/** Simple structured content: sections of paragraphs; lines beginning "- " form lists, "1. " ordered lists. */
export interface RichSection { h?: string; body: string[] }
export interface Article {
  slug: string;
  title: string;
  description: string;
  readMinutes: number;
  tools: string[];
  sections: RichSection[];
}
