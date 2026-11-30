import {
  DEFAULT_FILTERS,
  type Account,
  type CycleGroupBy,
  type CycleView,
  type Entry,
  type Filters,
  type Journal,
  type NudgeMode,
  type Profile,
  type Project,
  type Settings,
  type Visibility,
  normalizeUsername,
  validUsername,
} from '../data/types';
import { SEED_ACCOUNT, SEED_ENTRIES, SEED_JOURNAL, SEED_PROJECTS, SEED_SETTINGS, emptyJournal } from '../data/seed';
import { entryHasText, titleFrom, uid } from './format';

const KEY = 'mpbPrototype.v2';
const LEGACY_KEY = 'mpbPrototype.v1';

export type Toast = {
  id: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

export type StoreState = {
  accounts: Account[];
  sessionUserId: string | null;
  journals: Record<string, Journal>;
  entries: Entry[];
  projects: Project[];
  settings: Settings;
  filters: Filters;
  toast: Toast | null;
  selectedCycleId: string | null;
};

type Persisted = {
  accounts: Account[];
  sessionUserId: string | null;
  journals: Record<string, Journal>;
};

function normalizeVisibility(value: unknown): Visibility {
  return value === 'private' ? 'private' : 'public';
}

function normalizeEntry(raw: Partial<Entry> & Pick<Entry, 'id' | 'number' | 'title' | 'date' | 'content' | 'tags' | 'links' | 'attachments'>): Entry {
  return {
    ...raw,
    tags: raw.tags ?? [],
    links: raw.links ?? [],
    attachments: raw.attachments ?? [],
    visibility: normalizeVisibility(raw.visibility),
    published: raw.published !== false,
    okrPublic: Boolean(raw.okrPublic),
  };
}

function normalizeSettings(raw: Partial<Settings> | undefined): Settings {
  const incoming = raw ?? {};
  const view = incoming.cycleView;
  const group = incoming.cycleGroupBy;
  return {
    cycles: incoming.cycles?.length ? incoming.cycles : structuredClone(SEED_SETTINGS.cycles),
    nudgeMode: incoming.nudgeMode ?? 'auto',
    cycleView: view === 'index' || view === 'list' ? view : 'list',
    cycleGroupBy: group === 'category' || group === 'okr' || group === 'project' ? group : 'project',
    defaultVisibility: normalizeVisibility(incoming.defaultVisibility),
    visibilityHintDismissed: Boolean(incoming.visibilityHintDismissed),
    defaultOkrPublic: Boolean(incoming.defaultOkrPublic),
  };
}

function normalizeJournal(raw: (Partial<Omit<Journal, 'settings'>> & { settings?: Partial<Settings> }) | undefined): Journal {
  const entries = Array.isArray(raw?.entries) ? raw!.entries.map((e) => normalizeEntry(e)) : [];
  const projects = Array.isArray(raw?.projects) ? raw!.projects : [];
  return { entries, projects, settings: normalizeSettings(raw?.settings) };
}

function seedPersisted(): Persisted {
  return {
    accounts: [structuredClone(SEED_ACCOUNT)],
    sessionUserId: SEED_ACCOUNT.id,
    journals: { [SEED_ACCOUNT.id]: structuredClone(SEED_JOURNAL) },
  };
}

function migrateLegacy(): Persisted | null {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { entries?: Entry[]; projects?: Project[]; settings?: Partial<Settings> };
    const journal = normalizeJournal({
      entries: Array.isArray(data.entries) ? data.entries : structuredClone(SEED_ENTRIES),
      projects: Array.isArray(data.projects) ? data.projects : structuredClone(SEED_PROJECTS),
      settings: data.settings,
    });
    return {
      accounts: [structuredClone(SEED_ACCOUNT)],
      sessionUserId: SEED_ACCOUNT.id,
      journals: { [SEED_ACCOUNT.id]: journal },
    };
  } catch {
    return null;
  }
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const migrated = migrateLegacy();
      return migrated ?? seedPersisted();
    }
    const data = JSON.parse(raw) as Partial<Persisted>;
    const accounts = Array.isArray(data.accounts) && data.accounts.length ? data.accounts : [structuredClone(SEED_ACCOUNT)];
    const journals: Record<string, Journal> = {};
    const incoming = data.journals && typeof data.journals === 'object' ? data.journals : {};
    for (const account of accounts) {
      journals[account.id] = normalizeJournal(incoming[account.id] ?? (account.id === SEED_ACCOUNT.id ? SEED_JOURNAL : emptyJournal()));
    }
    const sessionUserId = data.sessionUserId === null
      ? null
      : (accounts.some((a) => a.id === data.sessionUserId) ? data.sessionUserId! : accounts[0]?.id ?? null);
    return { accounts, sessionUserId, journals };
  } catch {
    return seedPersisted();
  }
}

function nextNumber(entries: Entry[]): number {
  return entries.reduce((m, e) => Math.max(m, e.number), 0) + 1;
}

function emptySettings(): Settings {
  return structuredClone(SEED_SETTINGS);
}

function applyJournal(journal: Journal): Pick<StoreState, 'entries' | 'projects' | 'settings' | 'selectedCycleId'> {
  return {
    entries: journal.entries,
    projects: journal.projects,
    settings: journal.settings,
    selectedCycleId: journal.settings.cycles[journal.settings.cycles.length - 1]?.id ?? null,
  };
}

class Store {
  state: StoreState;
  private listeners = new Set<() => void>();
  private undoTimer: number | null = null;
  private snapshot: { entries: Entry[]; projects: Project[] } | null = null;

  constructor() {
    const persisted = load();
    const sessionId = persisted.sessionUserId;
    const journal = (sessionId && persisted.journals[sessionId]) ? persisted.journals[sessionId] : emptyJournal();
    this.state = {
      accounts: persisted.accounts,
      sessionUserId: sessionId,
      journals: persisted.journals,
      ...applyJournal(journal),
      filters: { ...DEFAULT_FILTERS },
      toast: null,
    };
    this.persist();
  }

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getSnapshot = (): StoreState => this.state;

  session(): Account | null {
    return this.state.accounts.find((a) => a.id === this.state.sessionUserId) ?? null;
  }

  isOnboarded(): boolean {
    return Boolean(this.session()?.profile);
  }

  accountByUsername(username: string): Account | undefined {
    const slug = normalizeUsername(username);
    return this.state.accounts.find((a) => a.profile?.username === slug);
  }

  journalForUser(userId: string): Journal | undefined {
    return this.state.journals[userId];
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  private persist() {
    const data: Persisted = {
      accounts: this.state.accounts,
      sessionUserId: this.state.sessionUserId,
      journals: this.state.journals,
    };
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  private writeBackJournal() {
    const id = this.state.sessionUserId;
    if (!id) return;
    this.state = {
      ...this.state,
      journals: {
        ...this.state.journals,
        [id]: {
          entries: this.state.entries,
          projects: this.state.projects,
          settings: this.state.settings,
        },
      },
    };
  }

  private set(patch: Partial<StoreState>, persist = true) {
    this.state = { ...this.state, ...patch };
    if (persist) this.writeBackJournal();
    if (persist) this.persist();
    this.emit();
  }

  private loadUser(userId: string, persist = true) {
    const journal = this.state.journals[userId] ?? emptyJournal();
    this.set({
      sessionUserId: userId,
      ...applyJournal(journal),
      filters: { ...DEFAULT_FILTERS },
      toast: null,
    }, persist);
  }

  signIn(email: string, password: string): string | null {
    const key = email.trim().toLowerCase();
    const account = this.state.accounts.find((a) => a.email.toLowerCase() === key);
    if (!account || account.password !== password) return 'Check your email or password.';
    this.loadUser(account.id);
    return null;
  }

  signUp(email: string, password: string): string | null {
    const key = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key)) return 'Enter a valid email.';
    if (password.length < 4) return 'Use at least 4 characters.';
    if (this.state.accounts.some((a) => a.email.toLowerCase() === key)) return 'That email already has an account.';
    const account: Account = {
      id: uid('u'),
      email: key,
      password,
      provider: 'email',
      profile: null,
    };
    this.state = {
      ...this.state,
      accounts: [...this.state.accounts, account],
      journals: { ...this.state.journals, [account.id]: emptyJournal() },
    };
    this.loadUser(account.id);
    return null;
  }

  continueWithGitHub() {
    const existing = this.state.accounts.find((a) => a.provider === 'github') ?? this.state.accounts.find((a) => a.id === SEED_ACCOUNT.id);
    if (existing) {
      this.loadUser(existing.id);
      return;
    }
    const account: Account = {
      id: uid('u'),
      email: 'github@users.mpb.app',
      password: uid('gh'),
      provider: 'github',
      profile: null,
    };
    this.state = {
      ...this.state,
      accounts: [...this.state.accounts, account],
      journals: { ...this.state.journals, [account.id]: emptyJournal() },
    };
    this.loadUser(account.id);
  }

  completeOnboarding(input: Profile): string | null {
    const account = this.session();
    if (!account) return 'Sign in first.';
    const username = normalizeUsername(input.username);
    if (!validUsername(username)) return 'Usernames start with a letter, then letters, numbers or a hyphen.';
    if (this.state.accounts.some((a) => a.id !== account.id && a.profile?.username === username)) {
      return 'That username is taken.';
    }
    const displayName = input.displayName.trim();
    if (!displayName) return 'Add a display name.';
    const profile: Profile = {
      username,
      displayName,
      headline: input.headline.trim(),
      bio: input.bio.trim(),
    };
    this.set({
      accounts: this.state.accounts.map((a) => (a.id === account.id ? { ...a, profile } : a)),
    });
    return null;
  }

  updateProfile(patch: Partial<Profile>): string | null {
    const account = this.session();
    if (!account?.profile) return 'No profile to update.';
    return this.completeOnboarding({ ...account.profile, ...patch });
  }

  signOut() {
    this.writeBackJournal();
    this.persist();
    this.state = {
      ...this.state,
      sessionUserId: null,
      entries: [],
      projects: [],
      settings: emptySettings(),
      filters: { ...DEFAULT_FILTERS },
      selectedCycleId: null,
      toast: null,
    };
    this.persist();
    this.emit();
  }

  setFilters(patch: Partial<Filters>) {
    this.set({ filters: { ...this.state.filters, ...patch } }, false);
  }

  clearFilters() {
    this.set({ filters: { ...DEFAULT_FILTERS } }, false);
  }

  setNudgeMode(nudgeMode: NudgeMode) {
    this.set({ settings: { ...this.state.settings, nudgeMode } });
  }

  setCycleView(cycleView: CycleView) {
    this.set({ settings: { ...this.state.settings, cycleView } });
  }

  setCycleGroupBy(cycleGroupBy: CycleGroupBy) {
    this.set({ settings: { ...this.state.settings, cycleGroupBy } });
  }

  setDefaultVisibility(defaultVisibility: Visibility) {
    this.set({ settings: { ...this.state.settings, defaultVisibility } });
  }

  setDefaultOkrPublic(defaultOkrPublic: boolean) {
    this.set({ settings: { ...this.state.settings, defaultOkrPublic } });
  }

  dismissVisibilityHint() {
    this.set({ settings: { ...this.state.settings, visibilityHintDismissed: true } });
  }

  setCycles(cycles: Settings['cycles']) {
    const selected = cycles.some((c) => c.id === this.state.selectedCycleId)
      ? this.state.selectedCycleId
      : cycles[cycles.length - 1]?.id ?? null;
    this.set({ settings: { ...this.state.settings, cycles }, selectedCycleId: selected });
  }

  selectCycle(id: string) {
    this.set({ selectedCycleId: id }, false);
  }

  upsertEntry(entry: Entry): Entry {
    const cleaned: Entry = {
      ...entry,
      title: titleFrom(entry.title, entry.content),
      tags: entry.tags.map((t) => t.trim()).filter(Boolean),
      visibility: normalizeVisibility(entry.visibility),
      published: Boolean(entry.published),
      okrPublic: Boolean(entry.okrPublic),
    };
    if (!entryHasText(cleaned.title, cleaned.content) && cleaned.title === 'Untitled') {
      return cleaned;
    }
    const exists = this.state.entries.some((e) => e.id === cleaned.id);
    const entries = exists
      ? this.state.entries.map((e) => (e.id === cleaned.id ? cleaned : e))
      : [cleaned, ...this.state.entries];
    this.set({ entries });
    return cleaned;
  }

  createDraft(): Entry {
    return {
      id: uid('e'),
      number: nextNumber(this.state.entries),
      title: '',
      date: new Date().toISOString(),
      content: '',
      tags: [],
      links: [],
      attachments: [],
      visibility: this.state.settings.defaultVisibility ?? 'public',
      published: false,
      okrPublic: this.state.settings.defaultOkrPublic ?? false,
    };
  }

  getEntry(id: string): Entry | undefined {
    return this.state.entries.find((e) => e.id === id);
  }

  getProject(id: string): Project | undefined {
    return this.state.projects.find((p) => p.id === id);
  }

  addProject(input: Pick<Project, 'name' | 'description' | 'status'>): Project {
    const project: Project = {
      id: uid('p'),
      name: input.name.trim() || 'Untitled project',
      description: input.description.trim(),
      status: input.status,
      startDate: new Date().toISOString(),
      links: [],
    };
    this.set({ projects: [...this.state.projects, project] });
    return project;
  }

  updateProject(project: Project) {
    this.set({ projects: this.state.projects.map((p) => (p.id === project.id ? project : p)) });
  }

  neighbors(id: string): { prev?: Entry; next?: Entry } {
    const sorted = [...this.state.entries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.number - a.number));
    const i = sorted.findIndex((e) => e.id === id);
    if (i < 0) return {};
    return { prev: sorted[i + 1], next: sorted[i - 1] };
  }

  deleteEntry(id: string) {
    const snapshot = {
      entries: this.state.entries.map((e) => ({ ...e })),
      projects: this.state.projects.map((p) => ({ ...p })),
    };
    this.snapshot = snapshot;
    if (this.undoTimer != null) window.clearTimeout(this.undoTimer);
    this.set({
      entries: this.state.entries.filter((e) => e.id !== id),
      toast: {
        id: uid('t'),
        message: 'Entry deleted.',
        actionLabel: 'Undo',
        onAction: () => this.undo(),
      },
    });
    this.undoTimer = window.setTimeout(() => {
      this.snapshot = null;
      this.dismissToast();
    }, 8000);
  }

  undo() {
    if (!this.snapshot) return;
    if (this.undoTimer != null) window.clearTimeout(this.undoTimer);
    this.set({ entries: this.snapshot.entries, projects: this.snapshot.projects, toast: null });
    this.snapshot = null;
  }

  dismissToast() {
    if (this.state.toast) this.set({ toast: null }, false);
  }

  showToast(message: string) {
    this.set({ toast: { id: uid('t'), message } }, false);
    if (this.undoTimer != null) window.clearTimeout(this.undoTimer);
    this.undoTimer = window.setTimeout(() => this.dismissToast(), 4000);
  }

  usernameTaken(username: string, exceptId?: string): boolean {
    const slug = normalizeUsername(username);
    return this.state.accounts.some((a) => a.id !== exceptId && a.profile?.username === slug);
  }

  resetDemo() {
    const session = this.session();
    const isArthur = session?.id === SEED_ACCOUNT.id;
    const accounts = isArthur
      ? this.state.accounts.map((a) => (a.id === SEED_ACCOUNT.id ? structuredClone(SEED_ACCOUNT) : a))
      : this.state.accounts;
    const journals = {
      ...this.state.journals,
      [SEED_ACCOUNT.id]: structuredClone(SEED_JOURNAL),
    };
    this.state = { ...this.state, accounts, journals };
    if (session?.id === SEED_ACCOUNT.id) {
      this.set({
        ...applyJournal(structuredClone(SEED_JOURNAL)),
        accounts,
        journals,
        filters: { ...DEFAULT_FILTERS },
        toast: null,
      });
    } else if (session) {
      this.set({
        accounts,
        journals,
        ...applyJournal(this.state.journals[session.id] ?? emptyJournal()),
        filters: { ...DEFAULT_FILTERS },
        toast: null,
      });
    } else {
      this.loadUser(SEED_ACCOUNT.id);
    }
  }
}

export const store = new Store();
