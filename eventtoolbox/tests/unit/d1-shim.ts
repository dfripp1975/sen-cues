// Minimal D1-compatible adapter over node:sqlite for tests.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
// Loaded via require: Vite cannot resolve the node:sqlite builtin as an ES import.
const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as typeof import('node:sqlite');
type DatabaseSync = InstanceType<typeof DatabaseSync>;
import type { D1Like } from '../../functions/_lib/env';

export function createTestDb(): D1Like & { raw: DatabaseSync } {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../../migrations/0001_init.sql', import.meta.url), 'utf8'));
  return {
    raw: db,
    prepare(sql: string) {
      return {
        bind(...values: unknown[]) {
          const stmt = db.prepare(sql);
          const v = values as (string | number | null)[];
          return {
            async first<T>() {
              return (stmt.get(...v) as T) ?? null;
            },
            async all<T>() {
              return { results: stmt.all(...v) as T[] };
            },
            async run() {
              const r = stmt.run(...v);
              return { meta: { changes: Number(r.changes) } };
            },
          };
        },
      };
    },
  };
}
