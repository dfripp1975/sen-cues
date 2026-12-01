/** Run-sheet engine: durations, overlaps, cascading time changes, multi-day. */
export interface RunItem {
  id: string;
  day: number; // 1-based day of the event (0 = setup day before, -1 not used)
  phase: 'setup' | 'live' | 'breakdown';
  start: string; // HH:MM
  end: string; // HH:MM
  activity: string;
  location: string;
  responsible: string;
  department: string;
  equipment: string;
  notes: string;
  status: 'planned' | 'confirmed' | 'done' | 'cancelled';
  fixed: boolean; // fixed-time items are not moved by cascades
}

export function toMinutes(t: string): number | null {
  if (!/^\d{1,2}:\d{2}$/.test(t)) return null;
  const [h, m] = t.split(':').map(Number);
  if (h > 23 || m > 59) return null;
  return h * 60 + m;
}

export function fromMinutes(m: number): string {
  const wrapped = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`;
}

/** Duration in minutes. An end before the start is treated as crossing midnight. */
export function durationOf(i: Pick<RunItem, 'start' | 'end'>): number | null {
  const s = toMinutes(i.start);
  const e = toMinutes(i.end);
  if (s === null || e === null) return null;
  return e >= s ? e - s : e + 1440 - s;
}

export function fmtDuration(mins: number | null): string {
  if (mins === null) return '—';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`;
}

function span(i: RunItem): [number, number] | null {
  const s = toMinutes(i.start);
  const d = durationOf(i);
  if (s === null || d === null) return null;
  return [s, s + d];
}

/** Ids of items that overlap another item on the same day AND at the same location (or with the same responsible person). */
export function findOverlaps(items: RunItem[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const live = items.filter((i) => i.status !== 'cancelled');
  for (let a = 0; a < live.length; a++)
    for (let b = a + 1; b < live.length; b++) {
      const x = live[a];
      const y = live[b];
      if (x.day !== y.day) continue;
      const sx = span(x);
      const sy = span(y);
      if (!sx || !sy) continue;
      if (!(sx[0] < sy[1] && sy[0] < sx[1])) continue;
      const sameLoc = x.location.trim() && x.location.trim().toLowerCase() === y.location.trim().toLowerCase();
      const samePerson = x.responsible.trim() && x.responsible.trim().toLowerCase() === y.responsible.trim().toLowerCase();
      if (!sameLoc && !samePerson) continue;
      const reason = sameLoc ? `same location (${x.location})` : `same person (${x.responsible})`;
      out.set(x.id, [...(out.get(x.id) ?? []), `${y.activity || 'Untitled'} — ${reason}`]);
      out.set(y.id, [...(out.get(y.id) ?? []), `${x.activity || 'Untitled'} — ${reason}`]);
    }
  return out;
}

export function sortRunItems(items: RunItem[]): RunItem[] {
  const phaseOrder = { setup: 0, live: 1, breakdown: 2 };
  return [...items].sort(
    (a, b) => a.day - b.day || phaseOrder[a.phase] - phaseOrder[b.phase] || (toMinutes(a.start) ?? 0) - (toMinutes(b.start) ?? 0),
  );
}

/**
 * Change an item's timing and shift every LATER non-fixed item on the same
 * day by the same delta (when `cascade` is true). Items keep their durations.
 * Order is taken from the list as given (the user's chosen order).
 */
export function retimeItem(items: RunItem[], id: string, newStart: string, newEnd: string, cascade: boolean): RunItem[] {
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) return items;
  const target = items[idx];
  const oldEnd = toMinutes(target.end);
  const ne = toMinutes(newEnd);
  const updated = items.map((i) => (i.id === id ? { ...i, start: newStart, end: newEnd } : i));
  if (!cascade || oldEnd === null || ne === null) return updated;
  let delta = ne - oldEnd;
  if (delta > 720) delta -= 1440;
  if (delta < -720) delta += 1440;
  if (delta === 0) return updated;
  return updated.map((i, k) => {
    if (k <= idx || i.day !== target.day || i.fixed || i.status === 'cancelled') return i;
    const s = toMinutes(i.start);
    const e = toMinutes(i.end);
    if (s === null || e === null) return i;
    return { ...i, start: fromMinutes(s + delta), end: fromMinutes(e + delta) };
  });
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const copy = [...items];
  const [x] = copy.splice(from, 1);
  copy.splice(to, 0, x);
  return copy;
}

export function totalsByDay(items: RunItem[]): { day: number; first: string; last: string; items: number }[] {
  const days = new Map<number, RunItem[]>();
  for (const i of items) if (i.status !== 'cancelled') days.set(i.day, [...(days.get(i.day) ?? []), i]);
  return [...days.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([day, list]) => {
      const spans = list.map(span).filter(Boolean) as [number, number][];
      return {
        day,
        first: spans.length ? fromMinutes(Math.min(...spans.map((s) => s[0]))) : '—',
        last: spans.length ? fromMinutes(Math.max(...spans.map((s) => s[1]))) : '—',
        items: list.length,
      };
    });
}
