import { useEffect } from 'react';
import { useRoute, useStore } from './ui/hooks';
import { Shell } from './ui/shell';
import { JournalScreen } from './screens/journal';
import { EditorScreen } from './screens/editor';
import { DetailScreen } from './screens/detail';
import { ProjectsScreen, ProjectDetailScreen } from './screens/projects';
import { ArchiveScreen } from './screens/archive';
import { TagsScreen } from './screens/tags';
import { SettingsScreen } from './screens/settings';
import { CycleScreen } from './screens/cycle';
import { ExportScreen } from './screens/export';
import { AuthScreen } from './screens/auth';
import { OnboardingScreen } from './screens/onboarding';
import { ProfileScreen } from './screens/profile';
import { store } from './logic/store';
import { isEditorRoute, type Route } from './logic/router';
import { ToastHost } from './ui/toast';

export function App() {
  const state = useStore();
  const [route, navigate] = useRoute();
  const session = store.session();
  const onboarded = store.isOnboarded();

  const effective: Route = resolveRoute(route, Boolean(session), onboarded);

  useEffect(() => {
    const next = resolveRoute(route, Boolean(session), onboarded);
    const same =
      next.name === route.name
      && (next.name !== 'profile' || (route.name === 'profile' && next.username === route.username && Boolean(next.asVisitor) === Boolean(route.asVisitor)));
    if (!same) navigate(next, { instant: true });
  }, [route, session, onboarded, navigate]);

  if (effective.name === 'profile') {
    return (
      <>
        <ProfileScreen username={effective.username} asVisitor={effective.asVisitor} navigate={navigate} />
        <ToastHost toast={state.toast} />
      </>
    );
  }

  if (effective.name === 'signin' || effective.name === 'signup') {
    return (
      <>
        <AuthScreen mode={effective.name} navigate={navigate} />
        <ToastHost toast={state.toast} />
      </>
    );
  }

  if (effective.name === 'onboarding') {
    return (
      <>
        <OnboardingScreen navigate={navigate} />
        <ToastHost toast={state.toast} />
      </>
    );
  }

  let body;
  if (effective.name === 'new') {
    body = <EditorScreen focusImpact={effective.focus === 'impact'} navigate={navigate} projects={state.projects} />;
  } else if (effective.name === 'edit') {
    const entry = store.getEntry(effective.id);
    body = entry
      ? <EditorScreen existing={entry} focusImpact={effective.focus === 'impact'} navigate={navigate} projects={state.projects} />
      : <Missing navigate={navigate} />;
  } else if (effective.name === 'detail') {
    const entry = store.getEntry(effective.id);
    body = entry
      ? <DetailScreen entry={entry} project={entry.projectId ? store.getProject(entry.projectId) : undefined} navigate={navigate} />
      : <Missing navigate={navigate} />;
  } else if (effective.name === 'projects') {
    body = <ProjectsScreen state={state} navigate={navigate} />;
  } else if (effective.name === 'project') {
    const project = store.getProject(effective.id);
    body = project
      ? <ProjectDetailScreen project={project} state={state} navigate={navigate} />
      : <Missing navigate={navigate} />;
  } else if (effective.name === 'archive') {
    body = <ArchiveScreen state={state} navigate={navigate} />;
  } else if (effective.name === 'tags') {
    body = <TagsScreen state={state} navigate={navigate} />;
  } else if (effective.name === 'settings') {
    body = <SettingsScreen state={state} navigate={navigate} />;
  } else if (effective.name === 'cycle') {
    body = <CycleScreen state={state} navigate={navigate} />;
  } else if (effective.name === 'export') {
    body = <ExportScreen state={state} navigate={navigate} />;
  } else {
    body = <JournalScreen state={state} navigate={navigate} />;
  }

  return (
    <Shell route={effective} navigate={navigate} state={state}>
      <div className={isEditorRoute(effective) ? 'is-editor' : undefined}>{body}</div>
    </Shell>
  );
}

function resolveRoute(route: Route, signedIn: boolean, onboarded: boolean): Route {
  if (route.name === 'profile') return route;
  if (!signedIn) return route.name === 'signup' ? route : { name: 'signin' };
  if (!onboarded) return { name: 'onboarding' };
  if (route.name === 'signin' || route.name === 'signup' || route.name === 'onboarding') return { name: 'journal' };
  return route;
}

function Missing({ navigate }: { navigate: (r: { name: 'journal' }) => void }) {
  return (
    <div className="page">
      <h1>That entry isn’t here.</h1>
      <p>It may have been deleted.</p>
      <button type="button" className="btn btn-secondary" onClick={() => navigate({ name: 'journal' })}>
        Back to journal
      </button>
    </div>
  );
}
