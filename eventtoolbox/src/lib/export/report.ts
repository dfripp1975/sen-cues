/** A tool's results in a neutral shape that every exporter understands. */
import type { Cell } from '@/lib/csv';

export interface ReportTable {
  title: string;
  head: string[];
  rows: Cell[][];
}

export interface ReportSpec {
  title: string;
  subtitle?: string;
  summary: [string, string][];
  tables: ReportTable[];
  notes?: string[];
}

export function slugFile(s: string): string {
  return (s || 'eventtoolbox').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'eventtoolbox';
}

export function stamp(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
