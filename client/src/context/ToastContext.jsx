import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CircleCheck, CircleAlert } from 'lucide-react';

const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

// Toasts auto-dismiss after 4s and are announced to screen readers (role="status").
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((type, message) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, type, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  const api = useMemo(() => ({ success: (m) => push('success', m), error: (m) => push('error', m) }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[100] flex flex-col items-center gap-2 px-4 md:bottom-6" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto flex max-w-md items-center gap-2 rounded-control bg-ink-900 px-4 py-3 text-[15px] text-white shadow-modal">
            {t.type === 'success'
              ? <CircleCheck size={20} className="shrink-0 text-sage-100" aria-hidden="true" />
              : <CircleAlert size={20} className="shrink-0 text-danger-100" aria-hidden="true" />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
