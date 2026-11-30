export const CATEGORIES = [
  'Build',
  'Learn',
  'Milestone',
  'Experiment',
  'Reflection',
  'Note',
] as const;

export type Category = (typeof CATEGORIES)[number];

export type ProjectStatus = 'active' | 'paused' | 'completed';

export type LinkRef = { label: string; url: string };
export type AttachmentRef = { name: string; size: string };

export type Visibility = 'public' | 'private';

export type Entry = {
  id: string;
  number: number;
  title: string;
  date: string;
  content: string;
  type?: Category;
  tags: string[];
  projectId?: string;
  links: LinkRef[];
  attachments: AttachmentRef[];
  impact?: string;
  okr?: string;
  visibility: Visibility;
  published: boolean;
  okrPublic: boolean;
};

export type Project = {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  startDate: string;
  links: LinkRef[];
};

export type Cycle = {
  id: string;
  name: string;
  start: string;
  end: string;
};

export type NudgeMode = 'auto' | 'on' | 'off';

export type CycleView = 'list' | 'index';
export type CycleGroupBy = 'project' | 'category' | 'okr';

export type Settings = {
  cycles: Cycle[];
  nudgeMode: NudgeMode;
  cycleView: CycleView;
  cycleGroupBy: CycleGroupBy;
  defaultVisibility: Visibility;
  visibilityHintDismissed: boolean;
  defaultOkrPublic: boolean;
};

export type Profile = {
  username: string;
  displayName: string;
  headline: string;
  bio: string;
};

export type AuthProvider = 'email' | 'github';

export type Account = {
  id: string;
  email: string;
  password: string;
  provider: AuthProvider;
  profile: Profile | null;
};

export type Journal = {
  entries: Entry[];
  projects: Project[];
  settings: Settings;
};

export type Filters = {
  query: string;
  category: Category | '';
  tag: string;
  projectId: string;
  thisCycle: boolean;
};

export const DEFAULT_FILTERS: Filters = {
  query: '',
  category: '',
  tag: '',
  projectId: '',
  thisCycle: false,
};

export const PROFILE_ORIGIN = 'https://mpb.app';

export function profileUrl(username: string): string {
  return `${PROFILE_ORIGIN}/u/${username}`;
}

export function effectiveVisibility(entry: Entry): Visibility {
  return entry.published ? entry.visibility : 'private';
}

export function isPublic(entry: Entry): boolean {
  return effectiveVisibility(entry) === 'public';
}

export function isOkrPublic(entry: Entry): boolean {
  return Boolean(entry.okrPublic);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0]!.slice(0, 1).toUpperCase();
  return (parts[0]!.slice(0, 1) + parts[parts.length - 1]!.slice(0, 1)).toUpperCase();
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '').slice(0, 24);
}

export function validUsername(raw: string): boolean {
  return /^[a-z][a-z0-9-]{1,23}$/.test(raw);
}
