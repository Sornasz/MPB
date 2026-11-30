import { useEffect, useState } from 'react';
import type { Toast as ToastData } from '../logic/store';
import { store } from '../logic/store';
import { Button } from './primitives';

export function ToastHost({ toast }: { toast: ToastData | null }) {
  const [visible, setVisible] = useState(false);
  const [current, setCurrent] = useState<ToastData | null>(null);

  useEffect(() => {
    if (toast) {
      setCurrent(toast);
      const id = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(id);
    }
    setVisible(false);
    const t = window.setTimeout(() => setCurrent(null), 230);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!current) return null;

  return (
    <div className={`toastWrap${visible ? ' is-on' : ''}`} role="status">
      <div className="toast">
        <span>{current.message}</span>
        {current.actionLabel ? (
          <Button variant="ghost" className="toastAction" onClick={current.onAction}>
            {current.actionLabel}
          </Button>
        ) : (
          <Button variant="ghost" className="toastAction" onClick={() => store.dismissToast()}>
            Dismiss
          </Button>
        )}
      </div>
    </div>
  );
}
