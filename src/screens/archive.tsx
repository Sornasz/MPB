import { useMemo, useState } from 'react';
import type { StoreState } from '../logic/store';
import { applyFilters, cycleContaining, groupByMonth } from '../logic/cycles';
import { plural } from '../logic/format';
import type { Route } from '../logic/router';
import { EntryRow } from '../ui/entryRow';
import { PageHead, SearchBar } from '../ui/shell';
import { EmptyState, Button } from '../ui/primitives';
import { store } from '../logic/store';

export function ArchiveScreen({ state, navigate }: { state: StoreState; navigate: (r: Route) => void }) {
  const years = useMemo(() => {
    const ys = new Set(state.entries.map((e) => new Date(e.date).getFullYear()));
    return [...ys].sort((a, b) => b - a);
  }, [state.entries]);
  const [year, setYear] = useState(years[0] ?? new Date().getFullYear());
  const cycle = cycleContaining(state.settings.cycles, new Date());
  const inYear = state.entries.filter((e) => new Date(e.date).getFullYear() === year);
  const visible = applyFilters(inYear, state.filters, cycle);
  const groups = groupByMonth(visible);
  const monthCounts = new Map<number, number>();
  for (const e of inYear) monthCounts.set(new Date(e.date).getMonth(), (monthCounts.get(new Date(e.date).getMonth()) ?? 0) + 1);

  return (
    <div className="page">
      <PageHead
        kicker={`Albums · ${year}`}
        title="Archive"
        deck="Every entry, in order. Browse by month or search the whole record."
      />
      <SearchBar value={state.filters.query} />
      <div className="yearNav">
        <Button variant="ghost" onClick={() => setYear((y) => y - 1)} aria-label="Previous year">‹</Button>
        <strong>{year}</strong>
        <Button variant="ghost" onClick={() => setYear((y) => y + 1)} aria-label="Next year">›</Button>
        <ul className="monthIndex">
          {Array.from({ length: 12 }, (_, m) => ({
            m,
            label: new Date(year, m, 1).toLocaleString('en-US', { month: 'long' }),
            n: monthCounts.get(m) ?? 0,
          })).filter((x) => x.n > 0 || year === new Date().getFullYear()).map((x) => (
            <li key={x.m}>
              <span>{x.label}</span>
              <span className="monoMute">{x.n || '—'}</span>
            </li>
          ))}
        </ul>
        <p className="mute">{plural(inYear.length, 'entry', 'entries')} in {year}</p>
      </div>
      {visible.length === 0 ? (
        <EmptyState
          title="Nothing in this view."
          body="Try another year, or clear the search. Your entries are all still here."
          action={<Button onClick={() => store.clearFilters()}>Clear search</Button>}
        />
      ) : (
        groups.map((g) => (
          <section key={g.key} className="monthBlock">
            <header className="monthHead">
              <h2>{g.label}</h2>
              <span className="mute">{plural(g.entries.length, 'entry', 'entries')}</span>
            </header>
            <div className="monthList">
              {g.entries.map((e) => (
                <EntryRow key={e.id} entry={e} compact highlight={state.filters.query} onOpen={() => navigate({ name: 'detail', id: e.id })} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
