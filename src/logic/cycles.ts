import { CATEGORIES, type Cycle, type CycleGroupBy, type Entry, type Filters, type Project } from '../data/types';
import { formatMonthYear, parseDate, startOfDay } from './format';

function inRange(iso: string, start: string, end: string): boolean {
  const t = startOfDay(parseDate(iso)).getTime();
  const a = startOfDay(parseDate(start + 'T00:00:00')).getTime();
  const b = startOfDay(parseDate(end + 'T23:59:59')).getTime();
  return t >= a && t <= b;
}

export function cycleContaining(cycles: Cycle[], at: Date): Cycle | undefined {
  const iso = `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;
  return cycles.find((c) => inRange(iso, c.start, c.end));
}

export function entriesInCycle(entries: Entry[], cycle: Cycle): Entry[] {
  return entries.filter((e) => inRange(e.date, cycle.start, cycle.end));
}

export function matchesFilters(entry: Entry, filters: Filters, cycle?: Cycle): boolean {
  if (filters.thisCycle && cycle && !inRange(entry.date, cycle.start, cycle.end)) return false;
  if (filters.category && entry.type !== filters.category) return false;
  if (filters.tag && !entry.tags.includes(filters.tag)) return false;
  if (filters.projectId && entry.projectId !== filters.projectId) return false;
  const q = filters.query.trim().toLowerCase();
  if (q) {
    const hay = `${entry.title}\n${entry.content}\n${entry.impact ?? ''}\n${entry.okr ?? ''}\n${entry.tags.join(' ')}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

export function applyFilters(entries: Entry[], filters: Filters, cycle?: Cycle): Entry[] {
  return entries.filter((e) => matchesFilters(e, filters, cycle));
}

export function groupByMonth(entries: Entry[]): { key: string; label: string; entries: Entry[] }[] {
  const map = new Map<string, Entry[]>();
  const order: string[] = [];
  const sorted = [...entries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.number - a.number));
  for (const e of sorted) {
    const d = parseDate(e.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!map.has(key)) {
      map.set(key, []);
      order.push(key);
    }
    map.get(key)!.push(e);
  }
  return order.map((key) => ({
    key,
    label: formatMonthYear(`${key}-01T00:00:00`),
    entries: map.get(key)!,
  }));
}

export type CycleStats = {
  cycle: Cycle;
  entries: Entry[];
  withImpact: number;
  withoutImpact: number;
  activeProjects: Project[];
  gapMonths: string[];
};

export function cycleStats(cycle: Cycle, entries: Entry[], projects: Project[]): CycleStats {
  const inCycle = entriesInCycle(entries, cycle).sort((a, b) => (a.date < b.date ? 1 : -1));
  const withImpact = inCycle.filter((e) => (e.impact ?? '').trim()).length;
  const ids = new Set(inCycle.map((e) => e.projectId).filter(Boolean) as string[]);
  const activeProjects = projects.filter((p) => ids.has(p.id) && p.status === 'active');
  const start = parseDate(cycle.start + 'T00:00:00');
  const end = parseDate(cycle.end + 'T00:00:00');
  const today = startOfDay(new Date());
  const last = end.getTime() < today.getTime() ? end : today;
  const months = new Set(inCycle.map((e) => {
    const d = parseDate(e.date);
    return `${d.getFullYear()}-${d.getMonth()}`;
  }));
  const gapMonths: string[] = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const lastMonth = new Date(last.getFullYear(), last.getMonth(), 1);
  while (cursor.getTime() <= lastMonth.getTime()) {
    const key = `${cursor.getFullYear()}-${cursor.getMonth()}`;
    if (!months.has(key)) gapMonths.push(formatMonthYear(cursor.toISOString()));
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return {
    cycle,
    entries: inCycle,
    withImpact,
    withoutImpact: inCycle.length - withImpact,
    activeProjects,
    gapMonths,
  };
}

export type EntryGroup = {
  id: string;
  label: string;
  entries: Entry[];
};

const NONE = 'none';

function newestFirst(entries: Entry[]): Entry[] {
  return [...entries].sort((a, b) => (a.date < b.date ? 1 : -1));
}

function byRecency(groups: EntryGroup[]): EntryGroup[] {
  return [...groups].sort((a, b) => {
    const da = a.entries[0]?.date ?? '';
    const db = b.entries[0]?.date ?? '';
    return da < db ? 1 : da > db ? -1 : a.label.localeCompare(b.label);
  });
}

/** Group deliveries for the Index view and the brief. "None" groups always sort last. */
export function groupEntries(entries: Entry[], projects: Project[], by: CycleGroupBy): EntryGroup[] {
  const sorted = newestFirst(entries);
  const byId = new Map(projects.map((p) => [p.id, p]));
  const buckets = new Map<string, EntryGroup>();

  const ensure = (id: string, label: string): EntryGroup => {
    let g = buckets.get(id);
    if (!g) {
      g = { id, label, entries: [] };
      buckets.set(id, g);
    }
    return g;
  };

  if (by === 'project') {
    for (const e of sorted) {
      const project = e.projectId ? byId.get(e.projectId) : undefined;
      if (project) ensure(project.id, project.name).entries.push(e);
      else ensure(NONE, 'No project').entries.push(e);
    }
  } else if (by === 'category') {
    for (const e of sorted) {
      if (e.type) ensure(e.type, e.type).entries.push(e);
      else ensure(NONE, 'No category').entries.push(e);
    }
  } else {
    for (const e of sorted) {
      const okr = (e.okr ?? '').trim();
      if (okr) ensure(`okr:${okr}`, okr).entries.push(e);
      else ensure(NONE, 'No OKR').entries.push(e);
    }
  }

  const none = buckets.get(NONE);
  buckets.delete(NONE);

  let named: EntryGroup[];
  if (by === 'category') {
    named = CATEGORIES.filter((c) => buckets.has(c)).map((c) => buckets.get(c)!);
    for (const g of buckets.values()) {
      if (!CATEGORIES.includes(g.id as (typeof CATEGORIES)[number])) named.push(g);
    }
  } else {
    named = byRecency([...buckets.values()]);
  }

  if (none && none.entries.length) named.push(none);
  return named;
}
