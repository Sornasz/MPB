import { useEffect, useRef, type ReactNode } from 'react';
import { IconClose } from './icons';
import { IconButton } from './primitives';

export function Modal({
  title,
  children,
  onClose,
  instant,
  labelledBy,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  instant?: boolean;
  labelledBy?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const id = labelledBy ?? 'modal-title';

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const root = panel.current;
    const focusable = root?.querySelector<HTMLElement>('[data-initial-focus], button, [href], input, select, textarea');
    focusable?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [onClose]);

  return (
    <div className={`modalRoot${instant ? ' is-instant' : ''}`} role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={panel} className="modal" role="dialog" aria-modal="true" aria-labelledby={id}>
        <header className="modalHead">
          <h2 id={id}>{title}</h2>
          <IconButton aria-label="Close" onClick={onClose}>
            <IconClose />
          </IconButton>
        </header>
        {children}
      </div>
    </div>
  );
}
