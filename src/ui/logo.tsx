export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`logo${compact ? ' is-compact' : ''}`}>
      <span className="logoMark">MPB</span>
      {!compact && <span className="logoSub">My Personal Brag</span>}
    </div>
  );
}
