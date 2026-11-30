import { useMemo, useState } from 'react';
import { CATEGORIES, initials, isPublic, profileUrl, type Category, type Entry } from '../data/types';
import { cyclePeriodLabel } from '../logic/brief';
import { entriesInCycle, groupEntries } from '../logic/cycles';
import { formatDayLong, plural } from '../logic/format';
import type { Route } from '../logic/router';
import { store } from '../logic/store';
import { IconChevron, IconCopy } from '../ui/icons';
import { Logo } from '../ui/logo';
import { Button, Select } from '../ui/primitives';

export function ProfileScreen({
  username,
  asVisitor,
  navigate,
}: {
  username: string;
  asVisitor?: boolean;
  navigate: (r: Route, opts?: { instant?: boolean }) => void;
}) {
  const account = store.accountByUsername(username);
  const session = store.session();
  const isOwner = Boolean(session && account && session.id === account.id);
  const visitor = !isOwner || Boolean(asVisitor);
  const journal = account ? store.journalForUser(account.id) : undefined;
  const profile = account?.profile;
  const [category, setCategory] = useState<Category | ''>('');
  const [projectId, setProjectId] = useState('');
  const [openRows, setOpenRows] = useState<Record<string, boolean>>({});

  const allEntries = journal?.entries ?? [];
  const publicEntries = allEntries.filter(isPublic);
  const privateCount = allEntries.length - publicEntries.length;
  const visible = useMemo(() => {
    return publicEntries.filter((e) => {
      if (category && e.type !== category) return false;
      if (projectId && e.projectId !== projectId) return false;
      return true;
    });
  }, [publicEntries, category, projectId]);

  const cycles = [...(journal?.settings.cycles ?? [])].sort((a, b) => (a.start < b.start ? 1 : -1));
  const projects = journal?.projects ?? [];
  const usedProjects = projects.filter((p) => publicEntries.some((e) => e.projectId === p.id));

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl(username));
      store.showToast('Profile link copied.');
    } catch {
      store.showToast('Couldn’t copy the link.');
    }
  };

  if (!account || !profile) {
    return (
      <div className="profilePage">
        <header className="profileBar">
          <button type="button" className="logoBtn" onClick={() => navigate(session ? { name: 'journal' } : { name: 'signin' })} aria-label="MPB home">
            <Logo compact />
          </button>
        </header>
        <div className="page">
          <h1>This profile isn’t here.</h1>
          <p className="deck">Check the username, or go back to MPB.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`profilePage${visitor ? ' is-visitor' : ''}`}>
      <header className="profileBar">
        <button type="button" className="logoBtn" onClick={() => navigate(session ? { name: 'journal' } : { name: 'signin' })} aria-label="MPB home">
          <Logo compact />
        </button>
        <div className="profileBarActions">
          {isOwner && (
            <Button
              variant="ghost"
              onClick={() => navigate({ name: 'profile', username, asVisitor: visitor ? undefined : true }, { instant: true })}
            >
              {visitor ? 'Back to owner view' : 'View as visitor'}
            </Button>
          )}
          {(isOwner && !visitor) && (
            <Button icon={<IconCopy size={16} />} onClick={() => void copyLink()}>Copy profile link</Button>
          )}
          {!session && (
            <Button variant="ghost" onClick={() => navigate({ name: 'signin' })}>Sign in</Button>
          )}
        </div>
      </header>

      {isOwner && visitor && (
        <p className="profileVisitorBanner" role="status">Viewing as a visitor. Private entries are hidden.</p>
      )}

      <div className="page profileBody">
        <header className="profileHead">
          <div className="avatar" aria-hidden="true">{initials(profile.displayName)}</div>
          <div>
            <h1>{profile.displayName}</h1>
            <p className="monoMute">@{profile.username}</p>
            {profile.headline && <p className="profileHeadline">{profile.headline}</p>}
            {profile.bio && <p className="profileBio">{profile.bio}</p>}
          </div>
        </header>

        {isOwner && !visitor && privateCount > 0 && (
          <p className="mute profilePrivateCount">{plural(privateCount, 'private entry hidden', 'private entries hidden')} · only you can see this.</p>
        )}

        <div className="profileFilters">
          <label>
            <span>Project</span>
            <Select value={projectId} onChange={(e) => setProjectId(e.target.value)} aria-label="Filter by project">
              <option value="">All projects</option>
              {usedProjects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
          </label>
          <label>
            <span>Category</span>
            <Select value={category} onChange={(e) => setCategory(e.target.value as Category | '')} aria-label="Filter by category">
              <option value="">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </label>
        </div>

        {cycles.map((cycle) => {
          const inCycle = entriesInCycle(visible, cycle);
          if (inCycle.length === 0) return null;
          const groups = groupEntries(inCycle, projects, 'project');
          return (
            <section key={cycle.id} className="profileCycle">
              <header className="profileCycleHead">
                <h2>{cycle.name}</h2>
                <p className="monoMute">{cyclePeriodLabel(cycle)}</p>
                <p className="mute">{plural(inCycle.length, 'public entry', 'public entries')}</p>
              </header>
              <div className="indexTree">
                {groups.map((group) => (
                  <section key={group.id} className="indexGroup is-open">
                    <div className="indexGroupHead">
                      <h3 className="indexGroupName">{group.label}</h3>
                      <span className="indexGroupCount">{plural(group.entries.length, 'delivery', 'deliveries')}</span>
                    </div>
                    <ul className="indexItems">
                      {group.entries.map((entry) => (
                        <ProfileDelivery
                          key={entry.id}
                          entry={entry}
                          open={Boolean(openRows[entry.id])}
                          onToggle={() => setOpenRows((s) => ({ ...s, [entry.id]: !s[entry.id] }))}
                          canOpen={!visitor && isOwner}
                          onOpen={() => navigate({ name: 'detail', id: entry.id })}
                        />
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </section>
          );
        })}

        {visible.length === 0 && (
          <p className="mute">{publicEntries.length === 0 ? 'No public entries yet.' : 'Nothing matches those filters.'}</p>
        )}
      </div>
    </div>
  );
}

function ProfileDelivery({
  entry,
  open,
  onToggle,
  canOpen,
  onOpen,
}: {
  entry: Entry;
  open: boolean;
  onToggle: () => void;
  canOpen: boolean;
  onOpen: () => void;
}) {
  const impact = (entry.impact ?? '').trim();
  const okr = (entry.okr ?? '').trim();
  const showOkr = Boolean(okr && entry.okrPublic);
  const scope = entry.content.trim() || entry.title.trim();
  return (
    <li className={`indexItem${open ? ' is-open' : ''}`}>
      <div className="indexRow">
        <button
          type="button"
          className={`indexToggle${open ? ' is-open' : ''}`}
          aria-expanded={open}
          aria-label={open ? `Collapse ${entry.title}` : `Expand ${entry.title}`}
          onClick={onToggle}
        >
          <IconChevron size={18} />
        </button>
        <span className="monoCaps indexDate">{formatDayLong(entry.date)}</span>
        <div className="indexMain">
          <button type="button" className="indexTitle" onClick={canOpen ? onOpen : onToggle}>
            {entry.title}
          </button>
          {impact ? <p className="indexImpactLine">{impact}</p> : null}
          {showOkr ? <p className="indexOkr">{okr}</p> : null}
        </div>
      </div>
      <div className={`indexReveal${open ? ' is-open' : ''}`}>
        <div className="indexRevealInner">
          <div className="indexDetail">
            <div>
              <p className="kicker">Scope</p>
              <p>{scope}</p>
            </div>
            {impact ? (
              <div>
                <p className="kicker">Impact</p>
                <p>{impact}</p>
              </div>
            ) : null}
            {showOkr ? (
              <div>
                <p className="kicker">OKR / metric</p>
                <p>{okr}</p>
              </div>
            ) : null}
            {canOpen && (
              <button type="button" className="textBtn indexOpen" onClick={onOpen}>
                Open entry
              </button>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
