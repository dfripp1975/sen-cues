import { describe, expect, it, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { buildBackup, validateBackup, cleanJson } from '@/storage/backup';
import { blankProject, migrateProject } from '@/storage/migrations';
import * as repo from '@/storage/repo';
import { __resetForTests } from '@/storage/idb';
import { searchTools } from '@/registry/search';
import { TOOLS, AVAILABLE_TOOLS } from '@/registry/tools';
import { CATEGORIES } from '@/registry/categories';
import { toCsv } from '@/lib/csv';

describe('Backup validation', () => {
  it('round-trips a backup', () => {
    const p = { ...blankProject('evt_1', 1), name: 'Test' };
    const res = validateBackup(JSON.stringify(buildBackup([p], [])));
    expect(res.ok).toBe(true);
    expect(res.projects[0].name).toBe('Test');
  });
  it('rejects corrupted JSON', () => {
    expect(validateBackup('{not json').ok).toBe(false);
  });
  it('rejects files without the format marker', () => {
    expect(validateBackup(JSON.stringify({ projects: [] })).ok).toBe(false);
  });
  it('rejects newer backup versions', () => {
    expect(validateBackup(JSON.stringify({ format: 'eventtoolbox-backup', version: 99, projects: [] })).ok).toBe(false);
  });
  it('strips prototype pollution keys', () => {
    const cleaned = cleanJson(JSON.parse('{"a":1,"__proto__":{"polluted":true}}')) as Record<string, unknown>;
    expect(Object.keys(cleaned)).toEqual(['a']);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
  it('sanitises bad field types', () => {
    const res = validateBackup(JSON.stringify({ format: 'eventtoolbox-backup', version: 1, projects: [{ id: 'x', name: 'N', capacity: 'lots', startDate: '31/12/2026', budgetItems: 'nope' }], documents: [] }));
    expect(res.ok).toBe(true);
    expect(res.projects[0].capacity).toBeNull();
    expect(res.projects[0].startDate).toBe('');
    expect(res.projects[0].budgetItems).toEqual([]);
  });
  it('migrates v0 records', () => {
    const m = migrateProject({ id: 'old', name: 'Old' });
    expect(m.schemaVersion).toBe(1);
    expect(m.tasks).toEqual([]);
    expect(m.docSettings.answers.food).toBe(true);
  });
});

describe('Repository (IndexedDB)', () => {
  beforeEach(() => __resetForTests());
  it('creates, duplicates, updates and deletes projects', async () => {
    const p = await repo.createProject({ name: 'Gala' });
    const dup = await repo.duplicateProject(p.id);
    expect(dup.name).toBe('Gala (copy)');
    await repo.updateProject(p.id, { ticketPrice: 30 });
    expect((await repo.getProject(p.id))!.ticketPrice).toBe(30);
    await repo.deleteProject(p.id);
    expect(await repo.getProject(p.id)).toBeUndefined();
  });
});

describe('Registry & search', () => {
  it('has 160 tools with unique ids and slugs', () => {
    expect(TOOLS).toHaveLength(160);
    expect(new Set(TOOLS.map((t) => t.id)).size).toBe(160);
    expect(new Set(TOOLS.map((t) => t.slug)).size).toBe(160);
  });
  it('has exactly 20 available launch tools: 10 free and 10 premium', () => {
    expect(AVAILABLE_TOOLS).toHaveLength(20);
    expect(AVAILABLE_TOOLS.filter((t) => t.access === 'free')).toHaveLength(10);
    expect(AVAILABLE_TOOLS.filter((t) => t.access === 'premium')).toHaveLength(10);
  });
  it('related tools reference available tools', () => {
    for (const t of AVAILABLE_TOOLS) for (const r of t.related) expect(AVAILABLE_TOOLS.some((a) => a.id === r)).toBe(true);
  });
  it('every category exists', () => {
    for (const t of TOOLS) expect(CATEGORIES.some((c) => c.id === t.category)).toBe(true);
  });
  it('finds tools by name, keyword and category', () => {
    expect(searchTools('profit')[0].tool.id).toBe('event-profit-calculator');
    expect(searchTools('run sheet')[0].tool.id).toBe('run-sheet-generator');
    expect(searchTools('eventbrite fees')[0].tool.id).toBe('booking-fee-calculator');
    expect(searchTools('catering').some((h) => h.tool.id === 'catering-cost-calculator')).toBe(true);
    expect(searchTools('qr code')).toHaveLength(0);
    expect(searchTools('qr code', { includePlanned: true })[0].tool.status).toBe('planned');
  });
});

describe('CSV export safety', () => {
  it('neutralises spreadsheet formulas and quotes values', () => {
    const csv = toCsv([['Name', 'Value'], ['=HYPERLINK("x")', '+1'], ['a,b', 'say "hi"']]);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain(`'+1`);
    expect(csv).toContain('"a,b"');
    expect(csv).toContain('"say ""hi"""');
  });
  it('keeps negative numbers as numbers', () => {
    expect(toCsv([[-5]])).toContain('-5');
  });
});
