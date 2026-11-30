import { initials, profileUrl, type Cycle, type NudgeMode, type Visibility } from '../data/types';
import { store, type StoreState } from '../logic/store';
import { uid } from '../logic/format';
import type { Route } from '../logic/router';
import { Button, Segmented, TextInput } from '../ui/primitives';
import { IconCopy } from '../ui/icons';
import { PageHead } from '../ui/shell';

export function SettingsScreen({ state, navigate }: { state: StoreState; navigate: (r: Route, opts?: { instant?: boolean }) => void }) {
  const { settings } = state;
  return (
    <div className="page settingsPage">
      <PageHead
        kicker="Preferences"
        title="Settings"
        deck="Your journal and public profile. Entries stay private until you press Done."
      />

      <AccountSettings navigate={navigate} />

      <section className="settingsBlock">
        <h2>Default visibility</h2>
        <p>After you press Done, new entries become public, unless you change this. Until then they stay private drafts.</p>
        <Segmented<Visibility>
          ariaLabel="Default visibility for new entries"
          value={settings.defaultVisibility}
          onChange={(v) => store.setDefaultVisibility(v)}
          options={[
            { id: 'public', label: 'Public by default' },
            { id: 'private', label: 'Private by default' },
          ]}
        />
      </section>

      <section className="settingsBlock">
        <h2>OKR on your profile</h2>
        <p>OKR and metric lines stay off the public profile unless you turn them on for an entry. Impact stays visible on public entries.</p>
        <label className="checkLabel">
          <input
            type="checkbox"
            checked={settings.defaultOkrPublic}
            onChange={(e) => store.setDefaultOkrPublic(e.target.checked)}
          />
          Show OKR publicly by default
        </label>
      </section>

      <section className="settingsBlock">
        <h2>Storage</h2>
        <p>This prototype keeps your account and entries on this device. Nothing is uploaded.</p>
        <p className="monoCaps">Local</p>
      </section>

      <section className="settingsBlock">
        <h2>Review cycles</h2>
        <p>H1 and H2 are the default. Rename them or change the dates to match your review year.</p>
        <div className="cycleEditor">
          {settings.cycles.map((c, i) => (
            <div key={c.id} className="cycleRow">
              <TextInput
                value={c.name}
                aria-label="Cycle name"
                onChange={(e) => updateCycle(settings.cycles, i, { name: e.target.value })}
              />
              <TextInput
                type="date"
                value={c.start}
                aria-label="Start"
                onChange={(e) => updateCycle(settings.cycles, i, { start: e.target.value })}
              />
              <TextInput
                type="date"
                value={c.end}
                aria-label="End"
                onChange={(e) => updateCycle(settings.cycles, i, { end: e.target.value })}
              />
              {settings.cycles.length > 1 && (
                <Button variant="ghost" onClick={() => store.setCycles(settings.cycles.filter((x) => x.id !== c.id))}>
                  Remove
                </Button>
              )}
            </div>
          ))}
          <Button
            onClick={() => {
              const last = settings.cycles[settings.cycles.length - 1];
              const year = last ? Number(last.end.slice(0, 4)) + (last.end.slice(5, 7) > '06' ? 1 : 0) : new Date().getFullYear();
              const next: Cycle = last && last.end.slice(5, 7) <= '06'
                ? { id: uid('c'), name: `H2 ${last.end.slice(0, 4)}`, start: `${last.end.slice(0, 4)}-07-01`, end: `${last.end.slice(0, 4)}-12-31` }
                : { id: uid('c'), name: `H1 ${year}`, start: `${year}-01-01`, end: `${year}-06-30` };
              store.setCycles([...settings.cycles, next]);
            }}
          >
            Add cycle
          </Button>
        </div>
      </section>

      <section className="settingsBlock">
        <h2>Brief export</h2>
        <p>A file for a review conversation. Sharing the work itself happens through your public profile link.</p>
        <Button onClick={() => navigate({ name: 'export' })}>Open brief export</Button>
      </section>

      <section className="settingsBlock">
        <h2>Type</h2>
        <p>Young Serif for titles and headings. Bricolage Grotesque for the rest, at its regular width. Commit Mono for dates, numbers, and shortcuts.</p>
      </section>

      <section className="settingsBlock">
        <h2>14-day nudge</h2>
        <p>A quiet line on the Journal when the last entry is more than 14 days old. No streak, no guilt.</p>
        <Segmented<NudgeMode>
          ariaLabel="14-day nudge"
          value={settings.nudgeMode}
          onChange={(v) => store.setNudgeMode(v)}
          options={[
            { id: 'auto', label: 'Auto' },
            { id: 'on', label: 'Always show' },
            { id: 'off', label: 'Hide' },
          ]}
        />
      </section>

      <section className="settingsBlock">
        <h2>Keyboard shortcuts</h2>
        <ul className="shortcutList">
          <li><kbd>⌘</kbd><kbd>N</kbd> New entry</li>
          <li><kbd>⌘</kbd><kbd>K</kbd> Search entries</li>
          <li><kbd>⌘</kbd><kbd>S</kbd> Save now (editor)</li>
          <li><kbd>Esc</kbd> Finish editor or close dialog</li>
          <li><kbd>?</kbd> Open settings</li>
          <li><kbd>L</kbd> Cycle list view</li>
          <li><kbd>I</kbd> Cycle index view</li>
          <li><kbd>←</kbd><kbd>→</kbd> Previous or next cycle</li>
        </ul>
      </section>

      <section className="settingsBlock">
        <h2>Demo data</h2>
        <p>Replace everything on this device with the sample journal.</p>
        <Button onClick={() => { store.resetDemo(); navigate({ name: 'journal' }); }}>Reset demo data</Button>
      </section>
    </div>
  );
}

function updateCycle(cycles: Cycle[], index: number, patch: Partial<Cycle>) {
  store.setCycles(cycles.map((c, i) => (i === index ? { ...c, ...patch } : c)));
}

function AccountSettings({ navigate }: { navigate: (r: Route, opts?: { instant?: boolean }) => void }) {
  const account = store.session();
  const profile = account?.profile;
  if (!account || !profile) return null;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl(profile.username));
      store.showToast('Profile link copied.');
    } catch {
      store.showToast('Couldn’t copy the link.');
    }
  };

  return (
    <section className="settingsBlock">
      <h2>Account</h2>
      <div className="accountBlock">
        <div className="avatar" aria-hidden="true">{initials(profile.displayName)}</div>
        <div>
          <p className="accountName">{profile.displayName}</p>
          <p className="monoMute">@{profile.username} · {account.email}</p>
        </div>
      </div>
      <div className="settingsActions">
        <Button onClick={() => navigate({ name: 'profile', username: profile.username })}>View profile</Button>
        <Button icon={<IconCopy size={16} />} onClick={() => void copyLink()}>Copy profile link</Button>
        <Button variant="ghost" onClick={() => { store.signOut(); navigate({ name: 'signin' }, { instant: true }); }}>Sign out</Button>
      </div>
    </section>
  );
}
