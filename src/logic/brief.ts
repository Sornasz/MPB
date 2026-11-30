import type { Entry, Project } from '../data/types';
import type { Cycle } from '../data/types';
import { formatDayLong, padNo, plural } from './format';
import { groupEntries } from './cycles';

function scopeOf(entry: Entry): string {
  return entry.content.trim() || entry.title.trim();
}

export function briefMarkdown(opts: {
  title: string;
  period?: string;
  entries: Entry[];
  projects: Project[];
}): string {
  const { title, period, entries, projects } = opts;
  const withImpact = entries.filter((e) => (e.impact ?? '').trim()).length;
  const groups = groupEntries(entries, projects, 'project');
  const lines: string[] = [`# Brief · ${title}`];
  if (period) lines.push(period);
  lines.push(`${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} · ${withImpact} with impact`, '');

  for (const group of groups) {
    lines.push(`## ${group.label}`);
    lines.push(plural(group.entries.length, 'delivery', 'deliveries'), '');
    for (const e of group.entries) {
      const meta = [padNo(e.number), e.type].filter(Boolean).join(' · ');
      lines.push(`### ${formatDayLong(e.date)} · ${e.title}`);
      if (meta) lines.push(meta);
      lines.push('');
      lines.push('#### Scope', scopeOf(e), '');
      if ((e.impact ?? '').trim()) lines.push('#### Impact', e.impact!.trim(), '');
      if ((e.okr ?? '').trim()) lines.push('#### OKR / metric', e.okr!.trim(), '');
    }
  }
  return lines.join('\n').trim() + '\n';
}

export function briefJson(opts: {
  title?: string;
  period?: string;
  entries: Entry[];
  projects: Project[];
}): string {
  const { title, period, entries, projects } = opts;
  const withImpact = entries.filter((e) => (e.impact ?? '').trim()).length;
  const payload = {
    title: title ?? null,
    period: period ?? null,
    entries: entries.length,
    withImpact,
    projects: groupEntries(entries, projects, 'project').map((group) => ({
      project: group.id === 'none' ? null : group.label,
      deliveries: group.entries.map((e) => ({
        number: e.number,
        date: e.date,
        title: e.title,
        type: e.type ?? null,
        tags: e.tags,
        scope: scopeOf(e),
        impact: (e.impact ?? '').trim() || null,
        okr: (e.okr ?? '').trim() || null,
      })),
    })),
  };
  return JSON.stringify(payload, null, 2) + '\n';
}

export function cyclePeriodLabel(cycle: Cycle): string {
  return `${formatDayLong(cycle.start + 'T00:00:00')} – ${formatDayLong(cycle.end + 'T00:00:00')}`;
}
