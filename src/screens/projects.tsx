import { useState } from 'react';
import type { Project, ProjectStatus } from '../data/types';
import { formatDayLong, padNo } from '../logic/format';
import type { Route } from '../logic/router';
import { store, type StoreState } from '../logic/store';
import { CategoryMark } from '../ui/primitives';
import { IconPlus } from '../ui/icons';
import { Modal } from '../ui/modal';
import { Button, EmptyState, Select, StatusPill, TextInput } from '../ui/primitives';
import { PageHead } from '../ui/shell';
import { ProjectRow } from '../ui/entryRow';

export function ProjectsScreen({ state, navigate }: { state: StoreState; navigate: (r: Route) => void }) {
  const [open, setOpen] = useState(false);
  const { projects, entries } = state;
  const active = projects.filter((p) => p.status === 'active').length;

  return (
    <div className="page">
      <PageHead
        kicker={`${projects.length} projects · ${active} active`}
        title="Projects"
        deck="A project is a thread through your entries, not a to-do list."
        actions={
          <Button variant="primary" icon={<IconPlus size={16} />} onClick={() => setOpen(true)}>New project</Button>
        }
      />
      {projects.length === 0 ? (
        <EmptyState
          title="No projects yet."
          body="Group entries around a thread of work when you want to look back on it later."
          action={<Button variant="primary" icon={<IconPlus size={16} />} onClick={() => setOpen(true)}>Create a project</Button>}
        />
      ) : (
        <div className="projectList">
          {projects.map((p) => (
            <ProjectRow
              key={p.id}
              project={p}
              entryCount={entries.filter((e) => e.projectId === p.id).length}
              onOpen={() => navigate({ name: 'project', id: p.id })}
            />
          ))}
        </div>
      )}
      {open && <NewProjectModal onClose={() => setOpen(false)} />}
    </div>
  );
}

function NewProjectModal({ onClose, onCreated }: { onClose: () => void; onCreated?: (p: Project) => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('active');
  return (
    <Modal title="New project" onClose={onClose}>
      <form
        className="formStack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          const p = store.addProject({ name, description, status });
          onCreated?.(p);
          onClose();
        }}
      >
        <label>
          <span>Name</span>
          <TextInput data-initial-focus value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label>
          <span>Short description</span>
          <TextInput value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <label>
          <span>Status</span>
          <Select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)}>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="completed">Completed</option>
          </Select>
        </label>
        <div className="modalActions">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">Create project</Button>
        </div>
      </form>
    </Modal>
  );
}

export function ProjectDetailScreen({
  project,
  state,
  navigate,
}: {
  project: Project;
  state: StoreState;
  navigate: (r: Route) => void;
}) {
  const related = state.entries.filter((e) => e.projectId === project.id).sort((a, b) => (a.date < b.date ? 1 : -1));
  return (
    <div className="page">
      <PageHead
        kicker="Projects"
        title={project.name}
        deck={project.description}
        actions={<StatusPill status={project.status} />}
      />
      <p className="mute">Started {formatDayLong(project.startDate)}</p>
      {project.links.length > 0 && (
        <section className="detailBlock">
          <p className="kicker">Links</p>
          <ul className="linkList">
            {project.links.map((l) => (
              <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer">{l.label}</a></li>
            ))}
          </ul>
        </section>
      )}
      <section className="detailBlock">
        <header className="monthHead">
          <h2>Related entries</h2>
          <span className="mute">{related.length === 1 ? '1 entry' : `${related.length} entries`}</span>
        </header>
        <div className="compactList">
          {related.map((e) => (
            <button key={e.id} type="button" className="compactRow" onClick={() => navigate({ name: 'detail', id: e.id })}>
              <span className="monoCaps">{formatDayLong(e.date)}</span>
              <CategoryMark type={e.type} />
              <span className="compactTitle">{e.title}</span>
              <span className="monoMute">{padNo(e.number)}</span>
            </button>
          ))}
        </div>
        <Button icon={<IconPlus size={16} />} onClick={() => navigate({ name: 'new' })}>Add entry to this project</Button>
      </section>
    </div>
  );
}
