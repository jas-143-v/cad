import { useEffect, useState } from 'react';
import './Toast.css';

let _dispatch = null;

export function toast(message, type = 'success') {
  if (_dispatch) _dispatch({ message, type, id: Date.now() + Math.random() });
}

const ICONS = { success: '✓', error: '✕', warning: '!', info: 'i' };

export default function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    _dispatch = (item) => {
      setToasts((prev) => [...prev, item]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, 3500);
    };
    return () => { _dispatch = null; };
  }, []);

  if (!toasts.length) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast--${t.type}`}>
          <span className="toast__icon">{ICONS[t.type] ?? 'i'}</span>
          <span className="toast__msg">{t.message}</span>
          <button
            className="toast__close"
            onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}