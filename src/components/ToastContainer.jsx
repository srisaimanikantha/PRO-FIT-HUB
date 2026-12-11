import React from 'react';
import Icon from './Icon';
import { useStore } from '../context/StoreContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useStore();
  if (!toasts.length) return null;

  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-item ${t.type}`}>
          <Icon
            name={
              t.type === 'error'
                ? 'AlertTriangle'
                : t.type === 'info'
                ? 'Info'
                : 'CheckCircle2'
            }
            size={20}
            tone={
              t.type === 'error' ? 'sale' : t.type === 'info' ? 'cyan' : 'neon'
            }
          />
          <span style={{ flex: 1 }}>{t.message}</span>
          {t.actionLabel && typeof t.onAction === 'function' && (
            <button
              type="button"
              className="chip"
              style={{ padding: '4px 10px', fontSize: '0.72rem' }}
              onClick={() => {
                t.onAction();
                dismissToast(t.id);
              }}
            >
              {t.actionLabel}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
