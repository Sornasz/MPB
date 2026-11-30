import type { SVGProps } from 'react';

type Props = SVGProps<SVGSVGElement> & { size?: number };

function I({ size = 20, children, ...rest }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...rest}>
      {children}
    </svg>
  );
}

const s = { stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export const IconJournal = (p: Props) => (
  <I {...p}>
    <path d="M7 4.5h9.5A2.5 2.5 0 0 1 19 7v13H8.5A2.5 2.5 0 0 1 6 17.5V4.5Z" {...s} />
    <path d="M6 4.5A2.5 2.5 0 0 0 3.5 7v10.5A2.5 2.5 0 0 1 6 17.5" {...s} />
    <path d="M10 8.5h6M10 12h6M10 15.5h3.5" {...s} />
  </I>
);

export const IconProjects = (p: Props) => (
  <I {...p}>
    <path d="M3.5 9.5V18A2.5 2.5 0 0 0 6 20.5h12a2.5 2.5 0 0 0 2.5-2.5V9.5" {...s} />
    <path d="M3.5 9.5h17A0 0 0 0 0 20.5 9.5V8A2.5 2.5 0 0 0 18 5.5h-4.1L12.5 4H6A2.5 2.5 0 0 0 3.5 6.5v3Z" {...s} />
  </I>
);

export const IconArchive = (p: Props) => (
  <I {...p}>
    <path d="M4 7.5h16v3H4v-3Z" {...s} />
    <path d="M5.5 10.5v8A1.5 1.5 0 0 0 7 20h10a1.5 1.5 0 0 0 1.5-1.5v-8" {...s} />
    <path d="M10 14h4" {...s} />
    <path d="M4 7.5l1.2-3h13.6L20 7.5" {...s} />
  </I>
);

export const IconTags = (p: Props) => (
  <I {...p}>
    <path d="M3.5 12.5v-5A2 2 0 0 1 5.5 5.5h5.2L20 14.8 14.8 20 3.5 12.5Z" {...s} />
    <circle cx="8" cy="9" r="1.15" fill="currentColor" />
  </I>
);

export const IconSettings = (p: Props) => (
  <I {...p}>
    <circle cx="12" cy="12" r="3" {...s} />
    <path d="M12 3.5v2.2M12 18.3V20.5M20.5 12h-2.2M5.7 12H3.5M17.9 6.1l-1.55 1.55M7.65 16.35 6.1 17.9M17.9 17.9l-1.55-1.55M7.65 7.65 6.1 6.1" {...s} />
  </I>
);

export const IconSearch = (p: Props) => (
  <I {...p}>
    <circle cx="11" cy="11" r="6.25" {...s} />
    <path d="M15.6 15.6 20 20" {...s} />
  </I>
);

export const IconPlus = (p: Props) => (
  <I {...p}>
    <path d="M12 5v14M5 12h14" {...s} />
  </I>
);

export const IconClose = (p: Props) => (
  <I {...p}>
    <path d="M6 6l12 12M18 6 6 18" {...s} />
  </I>
);

export const IconBack = (p: Props) => (
  <I {...p}>
    <path d="M14 5 7 12l7 7M7 12h11" {...s} />
  </I>
);

export const IconEdit = (p: Props) => (
  <I {...p}>
    <path d="M4.5 19.5h4L19 9l-4-4L4.5 15.5v4Z" {...s} />
    <path d="M13.2 6.8 17.2 10.8" {...s} />
  </I>
);

export const IconTrash = (p: Props) => (
  <I {...p}>
    <path d="M5 8h14M10 8V5.5h4V8M7 8l.7 11.5h8.6L17 8" {...s} />
  </I>
);

export const IconLink = (p: Props) => (
  <I {...p}>
    <path d="M10 14a5 5 0 0 0 7.07 0l1.41-1.41a5 5 0 0 0-7.07-7.07L10 6.93" {...s} />
    <path d="M14 10a5 5 0 0 0-7.07 0L5.5 11.41a5 5 0 0 0 7.07 7.07L14 17.07" {...s} />
  </I>
);

export const IconFile = (p: Props) => (
  <I {...p}>
    <path d="M7 3.5h6.5L18.5 9v11.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z" {...s} />
    <path d="M13.5 3.5V9h5.5" {...s} />
  </I>
);

export const IconDownload = (p: Props) => (
  <I {...p}>
    <path d="M12 4v10M8 10l4 4 4-4M5 19.5h14" {...s} />
  </I>
);

export const IconCopy = (p: Props) => (
  <I {...p}>
    <rect x="8" y="8" width="11" height="12" rx="1.5" {...s} />
    <path d="M5 16V5.5A1.5 1.5 0 0 1 6.5 4H16" {...s} />
  </I>
);

export const IconMenu = (p: Props) => (
  <I {...p}>
    <path d="M5 7h14M5 12h14M5 17h14" {...s} />
  </I>
);

export const IconChevron = (p: Props) => (
  <I {...p}>
    <path d="M9 6l6 6-6 6" {...s} />
  </I>
);

export const IconCalendar = (p: Props) => (
  <I {...p}>
    <rect x="4" y="5.5" width="16" height="14" rx="1.5" {...s} />
    <path d="M8 3.5v4M16 3.5v4M4 10h16" {...s} />
  </I>
);

export const IconDevice = (p: Props) => (
  <I {...p}>
    <rect x="4" y="5" width="16" height="11.5" rx="1.5" {...s} />
    <path d="M8 20h8M12 16.5V20" {...s} />
  </I>
);

export const IconCheck = (p: Props) => (
  <I {...p}>
    <path d="M5 12.5 9.5 17 19 7.5" {...s} />
  </I>
);

export const IconAlert = (p: Props) => (
  <I {...p}>
    <circle cx="12" cy="12" r="8.5" {...s} />
    <path d="M12 7.5v5.5M12 16.2h.01" {...s} />
  </I>
);

export const IconExternal = (p: Props) => (
  <I {...p}>
    <path d="M10 5.5H5.5V18.5H18.5V14" {...s} />
    <path d="M12 12 19 5M14.5 5H19v4.5" {...s} />
  </I>
);

export const IconFilter = (p: Props) => (
  <I {...p}>
    <path d="M4 6h16M7 12h10M10 18h4" {...s} />
  </I>
);

export const IconChevronLeft = (p: Props) => (
  <I {...p}>
    <path d="M14.5 5 8 12l6.5 7" {...s} />
  </I>
);

export const IconChevronRight = (p: Props) => (
  <I {...p}>
    <path d="M9.5 5 16 12l-6.5 7" {...s} />
  </I>
);

export const IconGlobe = (p: Props) => (
  <I {...p}>
    <circle cx="12" cy="12" r="8.25" {...s} />
    <path d="M3.8 12h16.4M12 3.75c2.2 2.3 3.3 5.2 3.3 8.25S14.2 18 12 20.25C9.8 18 8.7 15.05 8.7 12S9.8 6.05 12 3.75Z" {...s} />
  </I>
);

export const IconLock = (p: Props) => (
  <I {...p}>
    <rect x="6" y="11" width="12" height="9" rx="1.5" {...s} />
    <path d="M8.5 11V8.2A3.5 3.5 0 0 1 12 4.7 3.5 3.5 0 0 1 15.5 8.2V11" {...s} />
  </I>
);

export const IconMore = (p: Props) => (
  <I {...p}>
    <circle cx="6" cy="12" r="1.15" fill="currentColor" />
    <circle cx="12" cy="12" r="1.15" fill="currentColor" />
    <circle cx="18" cy="12" r="1.15" fill="currentColor" />
  </I>
);

export const IconGitHub = (p: Props) => (
  <I {...p}>
    <path
      fill="currentColor"
      d="M12 2C6.48 2 2 6.58 2 12.22c0 4.51 2.87 8.34 6.84 9.69.5.1.68-.22.68-.49v-1.7c-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.9 1.57 2.36 1.12 2.94.86.09-.66.35-1.12-.66-1.38-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.3 9.3 0 0 1 12 6.8c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.94.68 1.9v2.81c0 .27.18.59.69.49C19.14 20.55 22 16.73 22 12.22 22 6.58 17.52 2 12 2z"
    />
  </I>
);

export const IconProfile = (p: Props) => (
  <I {...p}>
    <circle cx="12" cy="9" r="3.25" {...s} />
    <path d="M5.5 19.2c.8-2.8 3.2-4.5 6.5-4.5s5.7 1.7 6.5 4.5" {...s} />
  </I>
);
