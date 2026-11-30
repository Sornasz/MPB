import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, type Category, type Entry, type Project } from '../data/types';
import { entryHasText, formatDayLong, formatTime, padNo } from '../logic/format';
import type { Route } from '../logic/router';
import { store } from '../logic/store';
import { IconBack, IconLink, IconPlus } from '../ui/icons';
import { useMedia } from '../ui/hooks';
import { Button, Chip, IconButton, Select } from '../ui/primitives';
import { VisibilityToggle } from '../ui/visibility';

type Status = 'draft' | 'saving' | 'saved';

export function EditorScreen({
  existing,
  focusImpact,
  navigate,
  projects,
}: {
  existing?: Entry;
  focusImpact?: boolean;
  navigate: (r: Route, opts?: { instant?: boolean }) => void;
  projects: Project[];
}) {
  const mobile = useMedia('(max-width: 639px)');
  const draftRef = useRef<Entry>(existing ? { ...existing } : store.createDraft());
  const [draft, setDraft] = useState<Entry>(draftRef.current);
  const [status, setStatus] = useState<Status>(existing ? 'saved' : 'draft');
  const [impactOpen, setImpactOpen] = useState(Boolean(focusImpact || existing?.impact || existing?.okr));
  const [tagDraft, setTagDraft] = useState('');
  const [linkDraft, setLinkDraft] = useState('');
  const [showFormat, setShowFormat] = useState(!mobile);
  const [newProject, setNewProject] = useState(false);
  const [projName, setProjName] = useState('');
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const impactRef = useRef<HTMLTextAreaElement>(null);
  const timer = useRef<number | null>(null);
  const persisted = useRef(Boolean(existing));

  useEffect(() => {
    titleRef.current?.focus();
    if (focusImpact) {
      setImpactOpen(true);
      setTimeout(() => impactRef.current?.focus(), 40);
    }
  }, [focusImpact]);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [draft.title]);

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  const patch = (partial: Partial<Entry>) => {
    const next = { ...draftRef.current, ...partial };
    draftRef.current = next;
    setDraft(next);
    setStatus('saving');
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => flush(next), 2000);
  };

  const flush = (entry = draftRef.current, opts?: { publish?: boolean }): Entry | null => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    if (!entryHasText(entry.title, entry.content)) {
      setStatus(persisted.current ? 'saved' : 'draft');
      return persisted.current ? entry : null;
    }
    const next: Entry = {
      ...entry,
      published: opts?.publish ? true : Boolean(entry.published),
    };
    const saved = store.upsertEntry(next);
    draftRef.current = saved;
    setDraft(saved);
    persisted.current = true;
    setStatus('saved');
    return saved;
  };

  const finish = (opts?: { instant?: boolean; publish?: boolean }) => {
    const saved = flush(draftRef.current, { publish: opts?.publish });
    if (saved) navigate({ name: 'detail', id: saved.id }, { instant: opts?.instant });
    else navigate({ name: 'journal' }, { instant: opts?.instant });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === 's') {
        e.preventDefault();
        flush();
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        finish({ instant: true });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const addTag = (raw: string) => {
    const tag = raw.trim().toLowerCase().replace(/^#/, '');
    if (!tag || draft.tags.includes(tag)) {
      setTagDraft('');
      return;
    }
    patch({ tags: [...draft.tags, tag] });
    setTagDraft('');
  };

  const addLink = () => {
    const raw = linkDraft.trim();
    if (!raw) return;
    const url = raw.startsWith('http') ? raw : `https://${raw}`;
    patch({ links: [...draft.links, { label: raw.replace(/^https?:\/\//, ''), url }] });
    setLinkDraft('');
  };

  const wrap = (before: string, after = before) => {
    const el = bodyRef.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b, value } = el;
    const next = value.slice(0, a) + before + value.slice(a, b) + after + value.slice(b);
    patch({ content: next });
    requestAnimationFrame(() => {
      el.focus();
      const pos = a + before.length;
      el.setSelectionRange(pos, pos + (b - a));
    });
  };

  const isDraft = !draft.published;
  const statusLabel = isDraft
    ? status === 'saving'
      ? 'Draft, private · saving…'
      : persisted.current
        ? 'Draft, private · saved'
        : 'Draft, private'
    : status === 'saving'
      ? 'Saving…'
      : 'Saved · just now';

  return (
    <div className="editorPage">
      <header className="editorHead">
        <IconButton aria-label="Back" onClick={() => finish()}>
          <IconBack />
        </IconButton>
        <div className="editorHeadMeta">
          <p className="kicker">{existing ? `Editing · ${padNo(draft.number)}` : `New entry · ${padNo(draft.number)}`}</p>
          <p className={`saveStatus is-${status}`}>{statusLabel}</p>
        </div>
        <div className="editorHeadActions">
          <VisibilityToggle value={draft.visibility} onChange={(visibility) => patch({ visibility })} />
          <Button variant="primary" className="doneBtn" onClick={() => finish({ publish: true })} disabled={!entryHasText(draft.title, draft.content) && !draft.published}>
            Done
          </Button>
        </div>
      </header>
      {!draft.published && !store.getSnapshot().settings.visibilityHintDismissed && draft.visibility === 'public' && (
        <div className="visHint" role="status">
          <p>Entries become public when you press Done. Make this private?</p>
          <div className="visHintActions">
            <Button variant="ghost" onClick={() => { patch({ visibility: 'private' }); store.dismissVisibilityHint(); }}>Make private</Button>
            <Button variant="ghost" onClick={() => store.dismissVisibilityHint()}>Keep public</Button>
          </div>
        </div>
      )}

      <div className="editorMeta">
        <span className="dateChip">{formatDayLong(draft.date)} · {formatTime(draft.date)}</span>
        <Select
          aria-label="Category"
          value={draft.type ?? ''}
          onChange={(e) => patch({ type: (e.target.value || undefined) as Category | undefined })}
        >
          <option value="">Category</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </Select>
        <Select
          aria-label="Project"
          value={draft.projectId ?? ''}
          onChange={(e) => {
            if (e.target.value === '__new') {
              setNewProject(true);
              return;
            }
            patch({ projectId: e.target.value || undefined });
          }}
        >
          <option value="">Project</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
          <option value="__new">Create project…</option>
        </Select>
        <span className="optionalHint">Category and project are optional</span>
      </div>

      {newProject && (
        <form
          className="inlineProject"
          onSubmit={(e) => {
            e.preventDefault();
            if (!projName.trim()) return;
            const p = store.addProject({ name: projName, description: '', status: 'active' });
            patch({ projectId: p.id });
            setProjName('');
            setNewProject(false);
          }}
        >
          <input value={projName} onChange={(e) => setProjName(e.target.value)} placeholder="Project name" autoFocus />
          <Button type="submit" variant="primary">Create</Button>
          <Button variant="ghost" onClick={() => setNewProject(false)}>Cancel</Button>
        </form>
      )}

      <textarea
        ref={titleRef}
        className="titleInput"
        rows={1}
        placeholder="Give it a title"
        value={draft.title}
        onChange={(e) => patch({ title: e.target.value })}
        aria-label="Title"
      />

      {(!mobile || showFormat) && (
        <div className="formatBar" role="toolbar" aria-label="Formatting">
          <button type="button" onClick={() => wrap('**')} title="Bold"><strong>B</strong></button>
          <button type="button" onClick={() => wrap('*')} title="Italic" aria-label="Italic"><span className="fmtItalic">I</span></button>
          <button type="button" onClick={() => wrap('## ', '')} title="Heading">H</button>
          <button type="button" onClick={() => wrap('- ', '')} title="List" aria-label="List">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 4h10M3 8h10M3 12h7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>
          </button>
          <button type="button" onClick={() => wrap('`')} title="Code">{'<>'}</button>
          <button type="button" onClick={() => wrap('[', '](url)')} title="Link"><IconLink size={16} /></button>
        </div>
      )}

      <textarea
        ref={bodyRef}
        className="bodyInput"
        placeholder="What did you build, learn or finish today? A sentence is enough."
        value={draft.content}
        onChange={(e) => patch({ content: e.target.value })}
        onFocus={() => { if (mobile) setShowFormat(true); }}
        aria-label="Entry body"
      />

      <section className="impactBlock">
        <button type="button" className="disclosure" aria-expanded={impactOpen} onClick={() => setImpactOpen((v) => !v)}>
          <span>Impact and OKR / metric</span>
          <span className="mute">{impactOpen ? 'Hide' : 'Optional'}</span>
        </button>
        {impactOpen && (
          <div className="impactFields">
            <label>
              <span>Impact</span>
              <textarea
                ref={impactRef}
                placeholder="What changed because of this?"
                value={draft.impact ?? ''}
                onChange={(e) => patch({ impact: e.target.value })}
              />
            </label>
            <label>
              <span>OKR / metric</span>
              <textarea
                placeholder="Any objective, KR, or metric — or leave blank."
                value={draft.okr ?? ''}
                onChange={(e) => patch({ okr: e.target.value })}
              />
            </label>
            <label className="checkLabel okrPublicToggle">
              <input
                type="checkbox"
                checked={Boolean(draft.okrPublic)}
                onChange={(e) => patch({ okrPublic: e.target.checked })}
              />
              Show OKR publicly
            </label>
            <p className="fieldHint">Hidden on your profile unless you turn this on. Impact stays visible.</p>
          </div>
        )}
      </section>

      <section className="tagEditor">
        <p className="kicker">Tags</p>
        <div className="tagRow">
          {draft.tags.map((t) => (
            <Chip key={t} onRemove={() => patch({ tags: draft.tags.filter((x) => x !== t) })}>{t}</Chip>
          ))}
          <input
            className="tagInput"
            value={tagDraft}
            placeholder="Add tag"
            onChange={(e) => setTagDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(tagDraft); } }}
          />
        </div>
      </section>

      <section className="linkEditor">
        <p className="kicker">Links</p>
        {draft.links.map((l) => (
          <div key={l.url} className="linkRow">
            <IconLink size={16} />
            <span>{l.label}</span>
            <button type="button" className="textBtn" onClick={() => patch({ links: draft.links.filter((x) => x.url !== l.url) })}>Remove</button>
          </div>
        ))}
        <div className="linkAdd">
          <input
            value={linkDraft}
            placeholder="example.com/notes"
            onChange={(e) => setLinkDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLink(); } }}
          />
          <Button icon={<IconPlus size={14} />} onClick={addLink}>Add</Button>
        </div>
      </section>

      <p className="editorHint">Markdown supported · a sentence is enough · Esc finishes</p>
    </div>
  );
}

