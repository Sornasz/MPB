import { useMemo, useState } from 'react';
import { isPublic } from '../data/types';
import { applyFilters, cycleContaining, entriesInCycle } from '../logic/cycles';
import { briefJson, briefMarkdown, cyclePeriodLabel } from '../logic/brief';
import { store, type StoreState } from '../logic/store';
import type { Route } from '../logic/router';
import { Button, Segmented } from '../ui/primitives';
import { PageHead } from '../ui/shell';
import { IconCopy, IconDownload } from '../ui/icons';

type Scope = 'all' | 'filter' | 'cycle';
type Format = 'markdown' | 'json';

export function ExportScreen({ state, navigate }: { state: StoreState; navigate: (r: Route) => void }) {
  const [scope, setScope] = useState<Scope>('cycle');
  const [format, setFormat] = useState<Format>('markdown');
  const [includePrivate, setIncludePrivate] = useState(true);
  const current = cycleContaining(state.settings.cycles, new Date());
  const selected = state.settings.cycles.find((c) => c.id === state.selectedCycleId) ?? current ?? state.settings.cycles[0];

  const entries = useMemo(() => {
    const base = scope === 'all'
      ? [...state.entries]
      : scope === 'filter'
        ? applyFilters(state.entries, state.filters, selected)
        : selected ? entriesInCycle(state.entries, selected) : [];
    return includePrivate ? base : base.filter(isPublic);
  }, [scope, state.entries, state.filters, selected, includePrivate]);

  const title = scope === 'cycle' && selected ? selected.name : scope === 'filter' ? 'Current filter' : 'All entries';
  const period = scope === 'cycle' && selected ? cyclePeriodLabel(selected) : undefined;
  const markdown = briefMarkdown({ title, period, entries, projects: state.projects });
  const json = briefJson({ title, period, entries, projects: state.projects });
  const text = format === 'markdown' ? markdown : json;
  const filename = `mpb-brief-${slug(title)}.${format === 'markdown' ? 'md' : 'json'}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      store.showToast('Copied to clipboard.');
    } catch {
      store.showToast('Couldn’t copy — select the preview instead.');
    }
  };

  const download = () => {
    const blob = new Blob([text], { type: format === 'markdown' ? 'text/markdown' : 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page exportPage">
      <PageHead
        kicker="Export"
        title="Brief for this cycle"
        deck="A file for a review conversation, grouped by project. Your public profile is how you share the work itself."
        actions={<Button variant="ghost" onClick={() => navigate({ name: 'cycle' })}>Back to cycle</Button>}
      />

      <div className="exportControls">
        <div>
          <p className="kicker">Scope</p>
          <Segmented<Scope>
            ariaLabel="Export scope"
            value={scope}
            onChange={setScope}
            options={[
              { id: 'all', label: `All · ${state.entries.length}` },
              { id: 'filter', label: 'Current filter' },
              { id: 'cycle', label: selected ? `This cycle · ${selected.name}` : 'This cycle' },
            ]}
          />
        </div>
        <div>
          <p className="kicker">Format</p>
          <Segmented<Format>
            ariaLabel="Export format"
            value={format}
            onChange={setFormat}
            options={[
              { id: 'markdown', label: 'Markdown' },
              { id: 'json', label: 'JSON' },
            ]}
          />
        </div>
      </div>

      <label className="checkLabel exportPrivate">
        <input
          type="checkbox"
          checked={includePrivate}
          onChange={(e) => setIncludePrivate(e.target.checked)}
        />
        Include private entries
      </label>

      <div className="exportActions">
        <Button icon={<IconCopy size={16} />} onClick={() => void copy()}>Copy</Button>
        <Button variant="primary" icon={<IconDownload size={16} />} onClick={download}>Download</Button>
      </div>

      <pre className="briefPreview" tabIndex={0}>{text}</pre>
    </div>
  );
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brief';
}
