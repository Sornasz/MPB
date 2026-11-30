import { useEffect, useState, type ReactNode } from 'react';
import type { Route } from '../logic/router';
import { initials } from '../data/types';
import { useMedia } from './hooks';
import {
  IconArchive, IconJournal, IconMenu, IconPlus, IconProjects, IconSearch, IconSettings, IconTags, IconClose, IconProfile,
} from './icons';
import { Logo } from './logo';
import { Button, IconButton } from './primitives';
import { ToastHost } from './toast';
import { store, type StoreState } from '../logic/store';

const NAV: { name: Route['name']; label: string; icon: typeof IconJournal; href: Route }[] = [
  { name: 'journal', label: 'Journal', icon: IconJournal, href: { name: 'journal' } },
  { name: 'projects', label: 'Projects', icon: IconProjects, href: { name: 'projects' } },
  { name: 'archive', label: 'Archive', icon: IconArchive, href: { name: 'archive' } },
  { name: 'tags', label: 'Tags', icon: IconTags, href: { name: 'tags' } },
  { name: 'settings', label: 'Settings', icon: IconSettings, href: { name: 'settings' } },
];

function activeName(route: Route): Route['name'] {
  if (route.name === 'detail' || route.name === 'edit' || route.name === 'new' || route.name === 'export' || route.name === 'cycle') return 'journal';
  if (route.name === 'project') return 'projects';
  return route.name;
}

function focusSearch() {
  document.getElementById('entry-search')?.focus();
}

export function SearchBar({
  value,
  placeholder = 'Search entries',
}: {
  value: string;
  placeholder?: string;
}) {
  return (
    <div className="searchRow">
      <label className="searchField">
        <IconSearch size={18} />
        <input
          id="entry-search"
          type="search"
          value={value}
          onChange={(e) => store.setFilters({ query: e.target.value })}
          placeholder={placeholder}
          aria-label="Search entries"
        />
        {value && (
          <button type="button" className="searchClear" aria-label="Clear search" onClick={() => store.setFilters({ query: '' })}>
            <IconClose size={16} />
          </button>
        )}
      </label>
    </div>
  );
}

export function Shell({
  route,
  navigate,
  state,
  children,
}: {
  route: Route;
  navigate: (r: Route, opts?: { instant?: boolean }) => void;
  state: StoreState;
  children: ReactNode;
}) {
  const mobile = useMedia('(max-width: 639px)');
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const active = activeName(route);
  const showSearch = route.name === 'journal' || route.name === 'archive';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      const t = e.target as HTMLElement | null;
      const inField = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if (meta && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        navigate({ name: 'new' }, { instant: true });
      }
      if (meta && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (mobile && showSearch) {
          setSearchOpen(true);
          requestAnimationFrame(() => focusSearch());
        } else {
          focusSearch();
        }
      }
      if (e.key === '?' && !inField && !meta) {
        e.preventDefault();
        navigate({ name: 'settings' }, { instant: true });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, mobile, showSearch]);

  useEffect(() => {
    if (searchOpen) requestAnimationFrame(() => focusSearch());
  }, [searchOpen]);

  useEffect(() => {
    if (!showSearch) setSearchOpen(false);
  }, [showSearch]);

  const go = (r: Route) => {
    setMenuOpen(false);
    navigate(r);
  };

  const navItems = (opts?: { skipSettings?: boolean }) =>
    NAV.filter((n) => !(opts?.skipSettings && n.name === 'settings')).map((n) => {
      const Icon = n.icon;
      return (
        <button
          key={n.name}
          type="button"
          className={`navItem${active === n.name ? ' is-on' : ''}`}
          onClick={() => go(n.href)}
          aria-current={active === n.name ? 'page' : undefined}
        >
          <Icon size={20} />
          <span>{n.label}</span>
        </button>
      );
    });

  return (
    <div className={`appShell${searchOpen ? ' is-search-open' : ''}`}>
      <aside className="sidebar">
        <button type="button" className="logoBtn" onClick={() => go({ name: 'journal' })} aria-label="MPB home">
          <Logo />
        </button>
        <nav className="sideNav" aria-label="Primary">{navItems()}</nav>
        <div className="sideFoot">
          <AccountFoot navigate={go} />
        </div>
      </aside>

      <div className="mobileHead">
        {route.name === 'journal' || route.name === 'archive' || route.name === 'projects' || route.name === 'tags' ? (
          <button type="button" className="logoBtn" onClick={() => go({ name: 'journal' })} aria-label="MPB home">
            <Logo compact />
          </button>
        ) : (
          <span />
        )}
        <div className="mobileHeadActions">
          {showSearch && (
            <IconButton
              aria-label="Search"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((v) => !v)}
            >
              {searchOpen ? <IconClose /> : <IconSearch />}
            </IconButton>
          )}
          <IconButton aria-label="Menu" onClick={() => setMenuOpen((v) => !v)}>
            <IconMenu />
          </IconButton>
        </div>
      </div>

      {menuOpen && (
        <div className="mobileMenu" role="dialog" aria-label="Menu">
          <button type="button" className="navItem" onClick={() => {
            const username = store.session()?.profile?.username;
            if (username) go({ name: 'profile', username });
          }}>
            <IconProfile size={20} />
            <span>Your profile</span>
          </button>
          <button type="button" className="navItem" onClick={() => go({ name: 'settings' })}>
            <IconSettings size={20} />
            <span>Settings</span>
          </button>
          <button type="button" className="navItem" onClick={() => go({ name: 'cycle' })}>
            <span>This cycle</span>
          </button>
          <button type="button" className="navItem" onClick={() => go({ name: 'export' })}>
            <span>Brief export</span>
          </button>
        </div>
      )}

      <main className="main">
        {children}
      </main>

      <nav className="tabBar" aria-label="Primary">
        {navItems({ skipSettings: true })}
      </nav>

      {route.name !== 'new' && route.name !== 'edit' && (
        <Button
          variant="primary"
          className="fab"
          icon={<IconPlus size={20} />}
          onClick={() => navigate({ name: 'new' })}
        >
          New entry
        </Button>
      )}

      <ToastHost toast={state.toast} />
    </div>
  );
}

export function PageHead({
  kicker,
  title,
  deck,
  actions,
}: {
  kicker?: string;
  title: string;
  deck?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="pageHead">
      <div>
        {kicker && <p className="kicker">{kicker}</p>}
        <h1>{title}</h1>
        {deck && <p className="deck">{deck}</p>}
      </div>
      {actions && <div className="pageActions">{actions}</div>}
    </header>
  );
}

function AccountFoot({ navigate }: { navigate: (r: Route) => void }) {
  const account = store.session();
  const profile = account?.profile;
  if (!profile) {
    return <p className="savedLocal">Saved on this device</p>;
  }
  return (
    <button type="button" className="accountFoot" onClick={() => navigate({ name: 'profile', username: profile.username })}>
      <span className="avatar is-sm" aria-hidden="true">{initials(profile.displayName)}</span>
      <span className="accountFootText">
        <span className="accountName">{profile.displayName}</span>
        <span className="monoMute">@{profile.username}</span>
      </span>
    </button>
  );
}
