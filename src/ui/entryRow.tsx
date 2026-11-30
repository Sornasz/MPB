import { effectiveVisibility, type Entry, type Project } from '../data/types';
import { formatDayShort, padNo, plural } from '../logic/format';
import { CategoryMark } from './primitives';
import { IconFile, IconLink } from './icons';
import { VisibilityMark } from './visibility';

export function EntryRow({
  entry,
  compact,
  highlight,
  onOpen,
}: {
  entry: Entry;
  compact?: boolean;
  highlight?: string;
  onOpen: () => void;
}) {
  return (
    <button type="button" className={`entryRow${compact ? ' is-compact' : ''}`} onClick={onOpen}>
      <div className="entryMeta">
        <span className="monoCaps">{formatDayShort(entry.date)}</span>
        {!compact && <span className="monoMute">{padNo(entry.number)}</span>}
      </div>
      <div className="entryBody">
        <div className="entryTop">
          <CategoryMark type={entry.type} />
          <VisibilityMark visibility={effectiveVisibility(entry)} labeled draft={!entry.published} />
          {compact && <span className="monoMute">{padNo(entry.number)}</span>}
        </div>
        <h3>{highlightText(entry.title, highlight)}</h3>
        {!compact && entry.content && <p className="entryExcerpt">{highlightText(excerpt(entry.content), highlight)}</p>}
        {!compact && (entry.impact ?? '').trim() && <p className="entryImpact">{entry.impact}</p>}
        {!compact && (
          <div className="entryFoot">
            <div className="tagRow">
              {entry.tags.map((t) => (
                <span key={t} className="chip is-static">{t}</span>
              ))}
            </div>
            <div className="entryRefs">
              {entry.links.length > 0 && (
                <span><IconLink size={14} /> {plural(entry.links.length, 'link', 'links')}</span>
              )}
              {entry.attachments.length > 0 && (
                <span><IconFile size={14} /> {plural(entry.attachments.length, 'file', 'files')}</span>
              )}
            </div>
          </div>
        )}
      </div>
    </button>
  );
}

export function ProjectRow({ project, entryCount, onOpen }: { project: Project; entryCount: number; onOpen: () => void }) {
  return (
    <button type="button" className="projectRow" onClick={onOpen}>
      <div className="entryMeta">
        <span className="kicker">Started</span>
        <span className="monoCaps">{formatDayShort(project.startDate).replace(/ \d+$/, '')} {new Date(project.startDate).getFullYear()}</span>
      </div>
      <div className="entryBody">
        <h3>{project.name}</h3>
        {project.description && <p className="entryExcerpt">{project.description}</p>}
        <div className="entryFoot">
          <span className={`status status-${project.status}`}>{project.status}</span>
          <span className="mute">{entryCount === 1 ? '1 entry' : `${entryCount} entries`}</span>
        </div>
      </div>
    </button>
  );
}

function excerpt(text: string): string {
  const t = text.replace(/\s+/g, ' ').trim();
  return t.length > 180 ? `${t.slice(0, 177)}…` : t;
}

function highlightText(text: string, q?: string) {
  if (!q || !q.trim()) return text;
  const needle = q.trim();
  const i = text.toLowerCase().indexOf(needle.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + needle.length)}</mark>
      {text.slice(i + needle.length)}
    </>
  );
}
