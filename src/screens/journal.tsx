import { useMemo, useState } from 'react';
import type { Category, Filters } from '../data/types';
import { CATEGORIES } from '../data/types';
import { applyFilters, cycleContaining, cycleStats, groupByMonth } from '../logic/cycles';
import { daysBetween, formatDayFull, formatDayLong, padNo, parseDate, plural } from '../logic/format';
import type { Route } from '../logic/router';
import { store, type StoreState } from '../logic/store';
import { EntryRow } from '../ui/entryRow';
import { IconFilter, IconPlus } from '../ui/icons';
import { Button, EmptyState, Select } from '../ui/primitives';
import { PageHead, SearchBar } from '../ui/shell';

export function JournalScreen({
  state,
  navigate,
}: {
  state: StoreState;
  navigate: (r: Route) => void;
}) {
  const { entries, projects, filters, settings } = state;
  const today = new Date();
  const currentCycle = cycleContaining(settings.cycles, today);
  const selected = settings.cycles.find((c) => c.id === state.selectedCycleId) ?? currentCycle;
  const cycle = filters.thisCycle ? (selected ?? currentCycle) : currentCycle;
  const visible = applyFilters(entries, filters, cycle);
  const groups = groupByMonth(visible);
  const stats = currentCycle ? cycleStats(currentCycle, entries, projects) : null;
  const last = [...entries].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  const days = last ? daysBetween(today, parseDate(last.date)) : 0;
  const showNudge =
    settings.nudgeMode === 'on' || (settings.nudgeMode === 'auto' && last && days > 14);

  const [filterOpen, setFilterOpen] = useState(false);

  const deck = useMemo(() => {
    if (filters.query.trim()) {
      return `${visible.length} ${visible.length === 1 ? 'result' : 'results'} · “${filters.query.trim()}”`;
    }
    const months = new Set(entries.map((e) => parseDate(e.date).getMonth() + '-' + parseDate(e.date).getFullYear())).size;
    return `${plural(entries.length, 'entry', 'entries')} across ${months} ${months === 1 ? 'month' : 'months'}. Keep a record of your progress.`;
  }, [entries, filters.query, visible.length]);

  return (
    <div className="page withRail">
      <div className="col">
        <PageHead
          kicker={formatDayFull(today.toISOString())}
          title="Journal"
          deck={filters.query.trim() ? undefined : deck}
          actions={
            <Button variant="primary" className="newEntryDesk" icon={<IconPlus size={16} />} onClick={() => navigate({ name: 'new' })}>
              New entry
            </Button>
          }
        />
        {filters.query.trim() && <p className="resultCount">{deck}</p>}

        <SearchBar value={filters.query} />

        {showNudge && last && (
          <div className="nudge">
            <p>Last entry {days} {days === 1 ? 'day' : 'days'} ago.</p>
            <Button variant="ghost" onClick={() => navigate({ name: 'new' })}>New entry</Button>
          </div>
        )}

        <div className="filterSlot">
          <Button
            variant={hasExtraFilters(filters) ? 'secondary' : 'ghost'}
            className="filterToggle"
            icon={<IconFilter size={16} />}
            onClick={() => setFilterOpen((v) => !v)}
            aria-expanded={filterOpen}
          >
            Filters{hasExtraFilters(filters) ? ' · on' : ''}
          </Button>
          {filterOpen && (
            <FilterPanel
              filters={filters}
              projects={projects}
              tags={allTags(entries)}
              cycleName={selected?.name ?? currentCycle?.name}
            />
          )}
        </div>

        {visible.length === 0 && entries.length === 0 && (
          <EmptyState
            title="A blank page."
            body="Write what you built, learned or shipped today. A sentence is enough — no streaks, no pressure."
            action={
              <Button variant="primary" icon={<IconPlus size={16} />} onClick={() => navigate({ name: 'new' })}>
                Write your first entry
              </Button>
            }
          />
        )}

        {visible.length === 0 && entries.length > 0 && (
          <EmptyState
            title="Nothing matches that."
            body="Try fewer words, or search by tag or project. Your entries are all still here."
            action={<Button onClick={() => store.clearFilters()}>Clear search</Button>}
          />
        )}

        {groups.map((g) => (
          <section key={g.key} className="monthBlock">
            <header className="monthHead">
              <h2>{g.label}</h2>
              <span className="mute">{plural(g.entries.length, 'entry', 'entries')}</span>
            </header>
            <div className="monthList">
              {g.entries.map((e) => (
                <EntryRow key={e.id} entry={e} highlight={filters.query} onOpen={() => navigate({ name: 'detail', id: e.id })} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {stats && currentCycle && (
        <aside className="rail">
          <p className="kicker">This cycle</p>
          <h2 className="railTitle">{currentCycle.name}</h2>
          <dl className="railStats">
            <div><dt>Entries</dt><dd>{stats.entries.length}</dd></div>
            <div><dt>With impact</dt><dd>{stats.withImpact}</dd></div>
            <div>
              <dt>Active projects</dt>
              <dd>
                {stats.activeProjects.length
                  ? stats.activeProjects.map((p) => p.name).join(', ')
                  : 'None'}
              </dd>
            </div>
            <div>
              <dt>Gaps</dt>
              <dd>{stats.gapMonths.length ? stats.gapMonths.join(', ') : 'None so far'}</dd>
            </div>
          </dl>
          <div className="railActions">
            <Button variant="ghost" onClick={() => navigate({ name: 'cycle' })}>Open cycle view</Button>
            <Button variant="ghost" onClick={() => {
              const username = store.session()?.profile?.username;
              if (username) navigate({ name: 'profile', username });
            }}>View profile</Button>
          </div>
          {last && (
            <p className="railLatest">Latest · {formatDayLong(last.date)} · {padNo(last.number)}</p>
          )}
        </aside>
      )}
    </div>
  );
}

function hasExtraFilters(f: Filters): boolean {
  return Boolean(f.category || f.tag || f.projectId || f.thisCycle);
}

function allTags(entries: { tags: string[] }[]): string[] {
  const map = new Map<string, number>();
  for (const e of entries) for (const t of e.tags) map.set(t, (map.get(t) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);
}

function FilterPanel({
  filters,
  projects,
  tags,
  cycleName,
}: {
  filters: Filters;
  projects: StoreState['projects'];
  tags: string[];
  cycleName?: string;
}) {
  return (
    <div className="filterPanel">
      <label>
        <span>Category</span>
        <Select
          value={filters.category}
          onChange={(e) => store.setFilters({ category: e.target.value as Category | '' })}
        >
          <option value="">All</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </Select>
      </label>
      <label>
        <span>Tag</span>
        <Select value={filters.tag} onChange={(e) => store.setFilters({ tag: e.target.value })}>
          <option value="">All</option>
          {tags.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </Select>
      </label>
      <label>
        <span>Project</span>
        <Select value={filters.projectId} onChange={(e) => store.setFilters({ projectId: e.target.value })}>
          <option value="">All</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </Select>
      </label>
      <label className="checkLabel">
        <input
          type="checkbox"
          checked={filters.thisCycle}
          onChange={(e) => store.setFilters({ thisCycle: e.target.checked })}
        />
        This cycle{cycleName ? ` · ${cycleName}` : ''}
      </label>
      {hasExtraFilters(filters) && (
        <Button variant="ghost" onClick={() => store.setFilters({ category: '', tag: '', projectId: '', thisCycle: false })}>
          Clear filters
        </Button>
      )}
    </div>
  );
}
