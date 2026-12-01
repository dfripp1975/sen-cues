/** Event Project Planner engine — tasks shared with the event workspace. */
import { parseISODate } from '@/lib/format';
import { daysBetween } from './dates';

export type TaskStatus = 'todo' | 'in_progress' | 'blocked' | 'done';
export type TaskPriority = 'high' | 'medium' | 'low';

export interface Task {
  id: string;
  title: string;
  workstream: string;
  owner: string;
  start: string;
  due: string;
  status: TaskStatus;
  priority: TaskPriority;
  dependsOn: string[];
  notes: string;
}

export interface TaskAnalysis {
  total: number;
  done: number;
  progressPercent: number | null;
  overdue: Task[];
  dueSoon: Task[];
  blockedByDependencies: { task: Task; waitingOn: Task[] }[];
  dependencyIssues: string[];
  byWorkstream: { workstream: string; total: number; done: number }[];
}

export function analyseTasks(tasks: Task[], today: Date, soonDays = 14): TaskAnalysis {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const done = tasks.filter((t) => t.status === 'done').length;
  const open = tasks.filter((t) => t.status !== 'done');
  const overdue = open.filter((t) => {
    const d = parseISODate(t.due);
    return d && daysBetween(today, d) < 0;
  });
  const dueSoon = open
    .filter((t) => {
      const d = parseISODate(t.due);
      if (!d) return false;
      const k = daysBetween(today, d);
      return k >= 0 && k <= soonDays;
    })
    .sort((a, b) => a.due.localeCompare(b.due));

  const blockedByDependencies = open
    .map((t) => ({ task: t, waitingOn: t.dependsOn.map((id) => byId.get(id)).filter((d): d is Task => !!d && d.status !== 'done') }))
    .filter((x) => x.waitingOn.length > 0);

  const dependencyIssues: string[] = [];
  for (const t of tasks) {
    for (const depId of t.dependsOn) {
      const dep = byId.get(depId);
      if (!dep) {
        dependencyIssues.push(`"${t.title}" depends on a task that no longer exists.`);
        continue;
      }
      if (dep.due && t.due && dep.due > t.due) dependencyIssues.push(`"${t.title}" is due before "${dep.title}", which it depends on.`);
    }
  }
  if (hasCycle(tasks)) dependencyIssues.push('Some tasks depend on each other in a loop. Remove one of the dependencies.');

  const ws = new Map<string, { total: number; done: number }>();
  for (const t of tasks) {
    const k = t.workstream || 'General';
    const w = ws.get(k) ?? { total: 0, done: 0 };
    w.total++;
    if (t.status === 'done') w.done++;
    ws.set(k, w);
  }

  return {
    total: tasks.length,
    done,
    progressPercent: tasks.length ? (done / tasks.length) * 100 : null,
    overdue,
    dueSoon,
    blockedByDependencies,
    dependencyIssues,
    byWorkstream: [...ws.entries()].map(([workstream, v]) => ({ workstream, ...v })),
  };
}

export function hasCycle(tasks: Task[]): boolean {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const state = new Map<string, 1 | 2>();
  const visit = (id: string): boolean => {
    if (state.get(id) === 1) return true;
    if (state.get(id) === 2) return false;
    state.set(id, 1);
    for (const d of byId.get(id)?.dependsOn ?? []) if (byId.has(d) && visit(d)) return true;
    state.set(id, 2);
    return false;
  };
  return tasks.some((t) => visit(t.id));
}
