export type Route =
  | { name: 'journal' }
  | { name: 'new'; focus?: 'impact' }
  | { name: 'detail'; id: string }
  | { name: 'edit'; id: string; focus?: 'impact' }
  | { name: 'projects' }
  | { name: 'project'; id: string }
  | { name: 'archive' }
  | { name: 'tags' }
  | { name: 'settings' }
  | { name: 'cycle' }
  | { name: 'export' }
  | { name: 'signin' }
  | { name: 'signup' }
  | { name: 'onboarding' }
  | { name: 'profile'; username: string; asVisitor?: boolean };

function qs(hash: string): URLSearchParams {
  const q = hash.split('?')[1] ?? '';
  return new URLSearchParams(q);
}

export function parseHash(raw: string): Route {
  const hash = raw.replace(/^#/, '');
  const [path] = hash.split('?');
  const parts = path.split('/').filter(Boolean);
  const focus = qs(hash).get('focus') === 'impact' ? 'impact' as const : undefined;
  if (parts.length === 0) return { name: 'journal' };
  if (parts[0] === 'new') return { name: 'new', focus };
  if (parts[0] === 'entries' && parts[1] && parts[2] === 'edit') return { name: 'edit', id: parts[1], focus };
  if (parts[0] === 'entries' && parts[1]) return { name: 'detail', id: parts[1] };
  if (parts[0] === 'projects' && parts[1]) return { name: 'project', id: parts[1] };
  if (parts[0] === 'projects') return { name: 'projects' };
  if (parts[0] === 'archive') return { name: 'archive' };
  if (parts[0] === 'tags') return { name: 'tags' };
  if (parts[0] === 'settings') return { name: 'settings' };
  if (parts[0] === 'cycle') return { name: 'cycle' };
  if (parts[0] === 'export') return { name: 'export' };
  if (parts[0] === 'signin') return { name: 'signin' };
  if (parts[0] === 'signup') return { name: 'signup' };
  if (parts[0] === 'onboarding') return { name: 'onboarding' };
  if (parts[0] === 'u' && parts[1]) {
    return { name: 'profile', username: parts[1], asVisitor: qs(hash).get('as') === 'visitor' };
  }
  return { name: 'journal' };
}

export function toHash(route: Route): string {
  switch (route.name) {
    case 'journal':
      return '#/';
    case 'new':
      return route.focus === 'impact' ? '#/new?focus=impact' : '#/new';
    case 'detail':
      return `#/entries/${route.id}`;
    case 'edit':
      return route.focus === 'impact' ? `#/entries/${route.id}/edit?focus=impact` : `#/entries/${route.id}/edit`;
    case 'projects':
      return '#/projects';
    case 'project':
      return `#/projects/${route.id}`;
    case 'archive':
      return '#/archive';
    case 'tags':
      return '#/tags';
    case 'settings':
      return '#/settings';
    case 'cycle':
      return '#/cycle';
    case 'export':
      return '#/export';
    case 'signin':
      return '#/signin';
    case 'signup':
      return '#/signup';
    case 'onboarding':
      return '#/onboarding';
    case 'profile':
      return route.asVisitor ? `#/u/${route.username}?as=visitor` : `#/u/${route.username}`;
  }
}

export function isEditorRoute(route: Route): boolean {
  return route.name === 'new' || route.name === 'edit';
}

export function isAuthRoute(route: Route): boolean {
  return route.name === 'signin' || route.name === 'signup' || route.name === 'onboarding';
}

export function isBareRoute(route: Route): boolean {
  return isAuthRoute(route) || route.name === 'profile';
}
