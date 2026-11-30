import { useState } from 'react';
import { effectiveVisibility, type Entry, type Project } from '../data/types';
import { formatDayFull, padNo } from '../logic/format';
import { Markdown } from '../logic/markdown';
import type { Route } from '../logic/router';
import { store } from '../logic/store';
import { IconBack, IconEdit, IconExternal, IconFile, IconTrash } from '../ui/icons';
import { Modal } from '../ui/modal';
import { Button, CategoryMark, Chip, IconButton, StatusPill } from '../ui/primitives';
import { VisibilityMark } from '../ui/visibility';

export function DetailScreen({
  entry,
  project,
  navigate,
}: {
  entry: Entry;
  project?: Project;
  navigate: (r: Route, opts?: { instant?: boolean }) => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const { prev, next } = store.neighbors(entry.id);
  const hasImpact = Boolean((entry.impact ?? '').trim());

  return (
    <article className="detailPage">
      <header className="detailHead">
        <IconButton aria-label="Back to journal" onClick={() => navigate({ name: 'journal' })}>
          <IconBack />
        </IconButton>
        <span className="kicker">Journal</span>
        <div className="detailActions">
          <Button icon={<IconEdit size={16} />} onClick={() => navigate({ name: 'edit', id: entry.id })}>Edit</Button>
          <Button variant="danger-ghost" icon={<IconTrash size={16} />} onClick={() => setConfirm(true)}>Delete</Button>
        </div>
      </header>

      <p className="detailMeta">
        <CategoryMark type={entry.type} />
        <VisibilityMark visibility={effectiveVisibility(entry)} labeled draft={!entry.published} />
        <span className="monoCaps">{padNo(entry.number)} · {formatDayFull(entry.date)}</span>
      </p>
      <h1>{entry.title}</h1>
      <div className="prose">
        <Markdown text={entry.content} />
      </div>

      {hasImpact ? (
        <section className="impactRead">
          <p className="kicker">Impact</p>
          <p>{entry.impact}</p>
          {(entry.okr ?? '').trim() && (
            <>
              <p className="kicker">OKR / metric</p>
              <p>{entry.okr}</p>
            </>
          )}
        </section>
      ) : (
        <Button className="addImpact" onClick={() => navigate({ name: 'edit', id: entry.id, focus: 'impact' })}>
          Add impact
        </Button>
      )}

      {entry.tags.length > 0 && (
        <section className="detailBlock">
          <p className="kicker">Tags</p>
          <div className="tagRow">
            {entry.tags.map((t) => (
              <Chip
                key={t}
                onClick={() => {
                  store.setFilters({ tag: t, query: '', category: '', projectId: '', thisCycle: false });
                  navigate({ name: 'journal' });
                }}
              >
                {t}
              </Chip>
            ))}
          </div>
        </section>
      )}

      {project && (
        <section className="detailBlock">
          <p className="kicker">Project</p>
          <button type="button" className="projectLink" onClick={() => navigate({ name: 'project', id: project.id })}>
            {project.name} <StatusPill status={project.status} />
          </button>
        </section>
      )}

      {(entry.links.length > 0 || entry.attachments.length > 0) && (
        <section className="detailBlock">
          <p className="kicker">Links & attachments</p>
          <ul className="linkList">
            {entry.links.map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noreferrer">
                  {l.label} <IconExternal size={14} />
                </a>
              </li>
            ))}
            {entry.attachments.map((a) => (
              <li key={a.name} className="fileItem">
                <IconFile size={16} /> {a.name} <span className="mute">{a.size}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav className="pager">
        {prev && (
          <button type="button" onClick={() => navigate({ name: 'detail', id: prev.id })}>
            <span className="kicker">Previous</span>
            <strong>{prev.title}</strong>
            <span className="monoMute">{formatDayFull(prev.date)}</span>
          </button>
        )}
        {next && (
          <button type="button" className="is-next" onClick={() => navigate({ name: 'detail', id: next.id })}>
            <span className="kicker">Next</span>
            <strong>{next.title}</strong>
            <span className="monoMute">{formatDayFull(next.date)}</span>
          </button>
        )}
      </nav>

      {confirm && (
        <Modal title="Delete this entry?" onClose={() => setConfirm(false)}>
          <p className="modalCopy">This removes the entry from your journal. Tags and projects stay. You can undo this for a few seconds.</p>
          <div className="modalSummary">
            <p className="monoCaps">{padNo(entry.number)} · {formatDayFull(entry.date)}</p>
            <p>{entry.title}</p>
          </div>
          <div className="modalActions">
            <Button data-initial-focus onClick={() => setConfirm(false)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirm(false);
                store.deleteEntry(entry.id);
                navigate({ name: 'journal' });
              }}
            >
              Delete entry
            </Button>
          </div>
        </Modal>
      )}
    </article>
  );
}
