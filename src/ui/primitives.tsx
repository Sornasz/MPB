import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost';
  icon?: ReactNode;
};

export function Button({ variant = 'secondary', icon, className = '', children, type = 'button', ...rest }: BtnProps) {
  return (
    <button type={type} className={`btn btn-${variant} ${className}`.trim()} {...rest}>
      {icon}
      {children ? <span>{children}</span> : null}
    </button>
  );
}

export function IconButton({ className = '', children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`iconBtn ${className}`.trim()} {...rest}>
      {children}
    </button>
  );
}

export function TextInput({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`textInput ${className}`.trim()} {...rest} />;
}

export function Select({ className = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`select ${className}`.trim()} {...rest}>
      {children}
    </select>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string }[];
  ariaLabel: string;
}) {
  return (
    <div className="segmented" role="radiogroup" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          className={value === o.id ? 'is-on' : undefined}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({
  children,
  active,
  onClick,
  onRemove,
  title,
}: {
  children: ReactNode;
  active?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  title?: string;
}) {
  const Comp = onClick ? 'button' : 'span';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      className={`chip${active ? ' is-on' : ''}`}
      onClick={onClick}
      title={title}
    >
      <span>{children}</span>
      {onRemove ? (
        <button type="button" className="chipX" aria-label="Remove" onClick={(e) => { e.stopPropagation(); onRemove(); }}>
          ×
        </button>
      ) : null}
    </Comp>
  );
}

export function CategoryMark({ type }: { type?: string }) {
  if (!type) return null;
  const cls = type === 'Milestone' ? 'is-milestone' : 'is-accent';
  return (
    <span className={`cat ${cls}`}>
      <i />
      {type}
    </span>
  );
}

export function StatusPill({ status }: { status: 'active' | 'paused' | 'completed' }) {
  return <span className={`status status-${status}`}>{status}</span>;
}

export function FieldHint({ children }: { children: ReactNode }) {
  return <p className="fieldHint">{children}</p>;
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="emptyRule" aria-hidden="true" />
      <h2 className="emptyTitle">{title}</h2>
      <p className="emptyBody">{body}</p>
      {action}
    </div>
  );
}
