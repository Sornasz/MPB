import type { StoreState } from '../logic/store';
import { store } from '../logic/store';
import type { Route } from '../logic/router';
import { Chip } from '../ui/primitives';
import { PageHead } from '../ui/shell';

export function TagsScreen({ state, navigate }: { state: StoreState; navigate: (r: Route) => void }) {
  const counts = new Map<string, number>();
  for (const e of state.entries) for (const t of e.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  const tags = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return (
    <div className="page">
      <PageHead
        kicker={`${tags.length} tags`}
        title="Tags"
        deck="Small labels you add while you write. Pick one to see its entries."
      />
      <div className="tagCloud">
        {tags.map(([t, n]) => (
          <Chip
            key={t}
            onClick={() => {
              store.setFilters({ tag: t, query: '', category: '', projectId: '', thisCycle: false });
              navigate({ name: 'journal' });
            }}
          >
            {t} · {n}
          </Chip>
        ))}
      </div>
      <p className="mute">Tags are created when you type them in the editor. Removing a tag never deletes an entry.</p>
    </div>
  );
}
