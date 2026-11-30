import type { Visibility } from '../data/types';
import { IconGlobe, IconLock } from './icons';

export function VisibilityMark({
  visibility,
  labeled = false,
  draft = false,
}: {
  visibility: Visibility;
  labeled?: boolean;
  draft?: boolean;
}) {
  const publicEntry = !draft && visibility !== 'private';
  const Icon = publicEntry ? IconGlobe : IconLock;
  const label = draft ? 'Draft, private' : publicEntry ? 'Public' : 'Private';
  return (
    <span className={`visMark vis-${publicEntry ? 'public' : 'private'}`}>
      <Icon size={14} />
      {labeled ? <span>{label}</span> : <span className="sr">{label}</span>}
    </span>
  );
}

export function VisibilityToggle({
  value,
  onChange,
}: {
  value: Visibility;
  onChange: (v: Visibility) => void;
}) {
  const next = value === 'public' ? 'private' : 'public';
  return (
    <button
      type="button"
      className={`visToggle is-${value}`}
      onClick={() => onChange(next)}
      aria-label={`Visibility: ${value}. Switch to ${next}.`}
    >
      {value === 'public' ? <IconGlobe size={18} /> : <IconLock size={18} />}
      <span>{value === 'public' ? 'Public' : 'Private'}</span>
    </button>
  );
}
