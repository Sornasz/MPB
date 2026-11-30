import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { effectiveVisibility, type CycleGroupBy, type CycleView, type Entry } from '../data/types';
import { cycleContaining, cycleStats, groupEntries } from '../logic/cycles';
import { formatDayLong, padNo, plural } from '../logic/format';
import type { Route } from '../logic/router';
import { store, type StoreState } from '../logic/store';
import { IconChevron, IconChevronLeft, IconChevronRight, IconMore } from '../ui/icons';
import { CategoryMark, IconButton, Segmented } from '../ui/primitives';
import { PageHead } from '../ui/shell';
import { VisibilityMark } from '../ui/visibility';

export function CycleScreen({ state, navigate }: { state: StoreState; navigate: (r: Route) => void }) {
  const current = cycleContaining(state.settings.cycles, new Date());
  const cycles = state.settings.cycles;
  const selected = cycles.find((c) => c.id === state.selectedCycleId) ?? current ?? cycles[0];
  if (!selected) return null;
  const stats = cycleStats(selected, state.entries, state.projects);
  const view = state.settings.cycleView;
  const groupBy = state.settings.cycleGroupBy;
  const index = cycles.findIndex((c) => c.id === selected.id);
  const prev = index > 0 ? cycles[index - 1] : undefined;
  const next = index >= 0 && index < cycles.length - 1 ? cycles[index + 1] : undefined;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const inField = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (inField || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key;
      if (key === 'l' || key === 'L') {
        e.preventDefault();
        store.setCycleView('list');
      } else if (key === 'i' || key === 'I') {
        e.preventDefault();
        store.setCycleView('index');
      } else if (key === 'ArrowLeft' && prev) {
        e.preventDefault();
        store.selectCycle(prev.id);
      } else if (key === 'ArrowRight' && next) {
        e.preventDefault();
        store.selectCycle(next.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [prev, next]);

  return (
    <div className="page">
      <PageHead
        kicker="Review cycle"
        title={selected.name}
        deck={`${formatDayLong(selected.start + 'T00:00:00')} – ${formatDayLong(selected.end + 'T00:00:00')}`}
        actions={<CycleOverflow navigate={navigate} />}
      />

      <div className="cycleToolbar">
        <Segmented<CycleView>
          ariaLabel="Cycle view"
          value={view}
          onChange={(v) => store.setCycleView(v)}
          options={[
            { id: 'list', label: 'List' },
            { id: 'index', label: 'Index' },
          ]}
        />
        {cycles.length > 1 && (
          <div className="cycleNav">
            <IconButton
              aria-label="Previous cycle"
              disabled={!prev}
              onClick={() => prev && store.selectCycle(prev.id)}
            >
              <IconChevronLeft />
            </IconButton>
            <Segmented
              ariaLabel="Cycle"
              value={selected.id}
              onChange={(id) => store.selectCycle(id)}
              options={cycles.map((c) => ({ id: c.id, label: c.name }))}
            />
            <IconButton
              aria-label="Next cycle"
              disabled={!next}
              onClick={() => next && store.selectCycle(next.id)}
            >
              <IconChevronRight />
            </IconButton>
          </div>
        )}
      </div>

      <dl className="cycleStats">
        <div>
          <dt>Entries</dt>
          <dd>{stats.entries.length}</dd>
        </div>
        <div>
          <dt>With impact</dt>
          <dd>{stats.withImpact}</dd>
        </div>
        <div>
          <dt>Active projects</dt>
          <dd>{stats.activeProjects.length ? stats.activeProjects.map((p) => p.name).join(', ') : 'None'}</dd>
        </div>
        <div>
          <dt>Gaps</dt>
          <dd>{stats.gapMonths.length ? stats.gapMonths.join(', ') : 'None so far'}</dd>
        </div>
      </dl>

      {view === 'index' ? (
        <IndexView
          entries={stats.entries}
          projects={state.projects}
          groupBy={groupBy}
          navigate={navigate}
        />
      ) : (
        <ListView
          entries={stats.entries}
          withoutImpact={stats.withoutImpact}
          navigate={navigate}
        />
      )}
    </div>
  );
}

function ListView({
  entries,
  withoutImpact,
  navigate,
}: {
  entries: Entry[];
  withoutImpact: number;
  navigate: (r: Route) => void;
}) {
  return (
    <>
      {withoutImpact > 0 && (
        <p className="mute">{plural(withoutImpact, 'entry has', 'entries have')} no impact written yet.</p>
      )}
      <div className="compactList">
        {entries.map((e) => (
          <button key={e.id} type="button" className="compactRow" onClick={() => navigate({ name: 'detail', id: e.id })}>
            <span className="monoCaps">{formatDayLong(e.date)}</span>
            <CategoryMark type={e.type} />
            <span className="compactTitle">{e.title} <VisibilityMark visibility={effectiveVisibility(e)} labeled draft={!e.published} /></span>
            {(e.impact ?? '').trim() ? <span className="impactDot" title="Has impact" /> : <span className="mute">No impact</span>}
            <span className="monoMute">{padNo(e.number)}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function IndexView({
  entries,
  projects,
  groupBy,
  navigate,
}: {
  entries: Entry[];
  projects: StoreState['projects'];
  groupBy: CycleGroupBy;
  navigate: (r: Route) => void;
}) {
  const groups = useMemo(() => groupEntries(entries, projects, groupBy), [entries, projects, groupBy]);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [openRows, setOpenRows] = useState<Record<string, boolean>>({});
  const [instant, setInstant] = useState<Record<string, boolean>>({});

  // New groups default open; don't reset user toggles when only entries change identity via same ids
  const groupIds = groups.map((g) => g.id).join('|');
  useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev };
      for (const id of groupIds.split('|')) {
        if (id && next[id] === undefined) next[id] = true;
      }
      return next;
    });
  }, [groupIds]);

  const toggleGroup = (id: string, fromKeyboard: boolean) => {
    setInstant((s) => ({ ...s, [`g:${id}`]: fromKeyboard }));
    setOpenGroups((s) => ({ ...s, [id]: !s[id] }));
  };
  const toggleRow = (id: string, fromKeyboard: boolean) => {
    setInstant((s) => ({ ...s, [`r:${id}`]: fromKeyboard }));
    setOpenRows((s) => ({ ...s, [id]: !s[id] }));
  };

  return (
    <div className="indexView">
      <div className="indexGroupBy">
        <p className="kicker">Group by</p>
        <Segmented<CycleGroupBy>
          ariaLabel="Group by"
          value={groupBy}
          onChange={(v) => store.setCycleGroupBy(v)}
          options={[
            { id: 'project', label: 'Project' },
            { id: 'category', label: 'Category' },
            { id: 'okr', label: 'OKR' },
          ]}
        />
      </div>

      <div className="indexTree">
        {groups.map((group) => {
          const open = openGroups[group.id] !== false;
          return (
            <section key={group.id} className={`indexGroup${open ? ' is-open' : ''}`}>
              <button
                type="button"
                className="indexGroupHead"
                aria-expanded={open}
                onClick={(e) => toggleGroup(group.id, e.detail === 0)}
              >
                <span className={`indexToggle${open ? ' is-open' : ''}`} aria-hidden="true">
                  <IconChevron size={18} />
                </span>
                <h2 className="indexGroupName">{group.label}</h2>
                <span className="indexGroupCount">{plural(group.entries.length, 'delivery', 'deliveries')}</span>
              </button>
              <Reveal open={open} instant={Boolean(instant[`g:${group.id}`])}>
                <ul className="indexItems">
                  {group.entries.map((e) => (
                    <IndexDelivery
                      key={e.id}
                      entry={e}
                      open={Boolean(openRows[e.id])}
                      instant={Boolean(instant[`r:${e.id}`])}
                      onToggle={(fromKeyboard) => toggleRow(e.id, fromKeyboard)}
                      onOpen={() => navigate({ name: 'detail', id: e.id })}
                      onAddImpact={() => navigate({ name: 'edit', id: e.id, focus: 'impact' })}
                    />
                  ))}
                </ul>
              </Reveal>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function IndexDelivery({
  entry,
  open,
  instant,
  onToggle,
  onOpen,
  onAddImpact,
}: {
  entry: Entry;
  open: boolean;
  instant: boolean;
  onToggle: (fromKeyboard: boolean) => void;
  onOpen: () => void;
  onAddImpact: () => void;
}) {
  const impact = (entry.impact ?? '').trim();
  const okr = (entry.okr ?? '').trim();
  const scope = entry.content.trim() || entry.title.trim();

  return (
    <li className={`indexItem${open ? ' is-open' : ''}`}>
      <div className="indexRow">
        <button
          type="button"
          className={`indexToggle${open ? ' is-open' : ''}`}
          aria-expanded={open}
          aria-label={open ? `Collapse ${entry.title}` : `Expand ${entry.title}`}
          onClick={(e) => onToggle(e.detail === 0)}
        >
          <IconChevron size={18} />
        </button>
        <span className="monoCaps indexDate">{formatDayLong(entry.date)}</span>
        <div className="indexMain">
          <div className="indexTitleRow">
            <button type="button" className="indexTitle" onClick={onOpen}>
              {entry.title}
            </button>
            <VisibilityMark visibility={effectiveVisibility(entry)} draft={!entry.published} />
          </div>
          {impact ? (
            <p className="indexImpactLine">{impact}</p>
          ) : (
            <button type="button" className="indexAddImpact" onClick={onAddImpact}>
              Add impact
            </button>
          )}
          {okr ? <p className="indexOkr">{okr}</p> : null}
        </div>
      </div>
      <Reveal open={open} instant={instant}>
        <div className="indexDetail">
          <div>
            <p className="kicker">Scope</p>
            <p>{scope}</p>
          </div>
          <div>
            <p className="kicker">Impact</p>
            {impact ? (
              <p>{impact}</p>
            ) : (
              <button type="button" className="indexAddImpact" onClick={onAddImpact}>
                Add impact
              </button>
            )}
          </div>
          {okr ? (
            <div>
              <p className="kicker">OKR / metric</p>
              <p>{okr}</p>
            </div>
          ) : null}
          <button type="button" className="textBtn indexOpen" onClick={onOpen}>
            Open entry
          </button>
        </div>
      </Reveal>
    </li>
  );
}

function Reveal({ open, instant, children }: { open: boolean; instant: boolean; children: ReactNode }) {
  return (
    <div className={`indexReveal${open ? ' is-open' : ''}${instant ? ' is-instant' : ''}`}>
      <div className="indexRevealInner">{children}</div>
    </div>
  );
}

function CycleOverflow({ navigate }: { navigate: (r: Route) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflowWrap">
      <IconButton aria-label="More" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <IconMore />
      </IconButton>
      {open && (
        <div className="overflowMenu" role="menu">
          <button type="button" role="menuitem" onClick={() => { setOpen(false); navigate({ name: 'export' }); }}>
            Brief export
          </button>
        </div>
      )}
    </div>
  );
}
