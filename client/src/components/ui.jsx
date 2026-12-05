import { useEffect, useId, useRef } from 'react';
import { CircleAlert, LoaderCircle, X } from 'lucide-react';
import { cld, initials } from '../utils/format';

// ---------- Buttons ----------
const VARIANTS = {
  primary: 'bg-sage-600 text-white hover:bg-sage-700 active:bg-sage-700',
  secondary: 'bg-surface border border-sage-600 text-sage-600 hover:bg-sage-50',
  destructive: 'bg-danger text-white hover:brightness-90',
  ghost: 'text-ink-500 hover:bg-canvas',
};
export const buttonClass = (variant = 'primary', extra = '') =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 text-[15px] font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 md:min-h-10 ${VARIANTS[variant]} ${extra}`;

export function Button({ variant = 'primary', loading = false, disabled, className = '', children, type = 'button', ...rest }) {
  return (
    <button type={type} disabled={disabled || loading} className={buttonClass(variant, className)} {...rest}>
      {loading && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export const Spinner = ({ size = 24 }) => <LoaderCircle size={size} className="animate-spin text-sage-600" aria-label="Loading" role="status" />;

// ---------- Form fields ----------
const fieldBase = 'w-full rounded-control border bg-surface px-3 text-[15px] text-ink-900 placeholder:text-ink-400';

export function Input({ label, error, icon: Icon, right, className = '', id, ...props }) {
  const autoId = useId();
  const fieldId = id || autoId;
  return (
    <div className={className}>
      {label && <label htmlFor={fieldId} className="mb-1 block text-[13px] font-medium text-ink-900">{label}</label>}
      <div className="relative">
        {Icon && <Icon size={20} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" aria-hidden="true" />}
        <input id={fieldId} aria-invalid={Boolean(error)} aria-describedby={error ? `${fieldId}-err` : undefined}
          className={`${fieldBase} h-11 ${Icon ? 'pl-10' : ''} ${right ? 'pr-11' : ''} ${error ? 'border-danger' : 'border-line'}`} {...props} />
        {right && <div className="absolute right-1 top-1/2 -translate-y-1/2">{right}</div>}
      </div>
      {error && <p id={`${fieldId}-err`} aria-live="polite" className="mt-1 text-[13px] text-danger">{error}</p>}
    </div>
  );
}

export function Textarea({ label, error, className = '', id, ...props }) {
  const autoId = useId();
  const fieldId = id || autoId;
  return (
    <div className={className}>
      {label && <label htmlFor={fieldId} className="mb-1 block text-[13px] font-medium text-ink-900">{label}</label>}
      <textarea id={fieldId} aria-invalid={Boolean(error)} aria-describedby={error ? `${fieldId}-err` : undefined}
        className={`${fieldBase} py-2 ${error ? 'border-danger' : 'border-line'}`} {...props} />
      {error && <p id={`${fieldId}-err`} aria-live="polite" className="mt-1 text-[13px] text-danger">{error}</p>}
    </div>
  );
}

export function Select({ label, error, className = '', id, children, ...props }) {
  const autoId = useId();
  const fieldId = id || autoId;
  return (
    <div className={className}>
      {label && <label htmlFor={fieldId} className="mb-1 block text-[13px] font-medium text-ink-900">{label}</label>}
      <select id={fieldId} aria-invalid={Boolean(error)} className={`${fieldBase} h-11 ${error ? 'border-danger' : 'border-line'}`} {...props}>{children}</select>
      {error && <p aria-live="polite" className="mt-1 text-[13px] text-danger">{error}</p>}
    </div>
  );
}

// ---------- Display ----------
const AVATAR_SIZES = { sm: 'h-8 w-8 text-[12px]', md: 'h-10 w-10 text-[14px]', lg: 'h-24 w-24 text-[28px] md:h-[120px] md:w-[120px]' };
export function Avatar({ user, size = 'md', className = '' }) {
  const cls = `${AVATAR_SIZES[size]} shrink-0 rounded-full object-cover ${className}`;
  if (user?.profilePhoto) return <img src={cld(user.profilePhoto, 'f_auto,q_auto,w_160,h_160,c_fill')} alt={`${user.name}'s profile photo`} className={cls} />;
  return (
    <span className={`${cls} inline-flex items-center justify-center bg-sage-100 font-medium text-sage-700`} role="img" aria-label={user?.name || 'User'}>
      {initials(user?.name)}
    </span>
  );
}

const BADGES = {
  verified: 'bg-sage-100 text-sage-700',
  pending: 'bg-sand-100 text-sand-700',
  danger: 'bg-danger-100 text-danger',
  neutral: 'bg-canvas text-ink-500',
};
export const Badge = ({ tone = 'neutral', children, className = '' }) => (
  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-4 ${BADGES[tone]} ${className}`}>{children}</span>
);

export const statusTone = { verified: 'verified', pending: 'pending', suspended: 'danger', open: 'pending', kept: 'verified', removed: 'danger', active: 'verified' };

export const Skeleton = ({ className = '' }) => <div className={`animate-pulse rounded-control bg-line ${className}`} aria-hidden="true" />;

export function PostSkeleton() {
  return (
    <div className="rounded-card border border-line bg-surface p-4 shadow-card" aria-hidden="true">
      <div className="flex items-center gap-3"><Skeleton className="h-10 w-10 !rounded-full" /><div className="space-y-2"><Skeleton className="h-3 w-32" /><Skeleton className="h-3 w-20" /></div></div>
      <Skeleton className="mt-4 h-4 w-3/4" />
      <Skeleton className="mt-4 aspect-[4/3] w-full" />
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center rounded-card border border-line bg-surface px-6 py-10 text-center shadow-card">
      {Icon && <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-sage-100 text-sage-700"><Icon size={26} aria-hidden="true" /></span>}
      <h2 className="text-[18px] font-medium">{title}</h2>
      {text && <p className="mt-1 max-w-sm text-ink-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-card border border-line bg-surface px-6 py-10 text-center shadow-card">
      <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-danger-100 text-danger"><CircleAlert size={26} aria-hidden="true" /></span>
      <h2 className="text-[18px] font-medium">Something went wrong</h2>
      <p className="mt-1 max-w-sm text-ink-500">{message}</p>
      {onRetry && <Button variant="secondary" className="mt-4" onClick={onRetry}>Retry</Button>}
    </div>
  );
}

export function LoadMore({ hasMore, loading, onClick }) {
  if (!hasMore) return null;
  return <div className="flex justify-center py-2"><Button variant="secondary" loading={loading} onClick={onClick}>Load more</Button></div>;
}

// ---------- Modal (focus trap, Esc to close, returns focus) ----------
const FOCUSABLE = 'a[href],button:not([disabled]),textarea,input,select,[tabindex]:not([tabindex="-1"])';

export function Modal({ open, onClose, title, children, className = '' }) {
  const ref = useRef(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const node = ref.current;
    (node?.querySelector('[data-autofocus]') || node?.querySelector(FOCUSABLE))?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); }
      if (e.key === 'Tab' && node) {
        const items = [...node.querySelectorAll(FOCUSABLE)];
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/45 p-0 sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId}
        className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-card bg-surface shadow-modal sm:max-w-[560px] sm:rounded-card ${className}`}>
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 id={titleId} className="text-[18px] font-medium">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-control text-ink-500 hover:bg-canvas md:h-10 md:w-10">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Confirm', destructive = false, loading = false, onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-ink-500">{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant={destructive ? 'destructive' : 'primary'} loading={loading} onClick={onConfirm} data-autofocus>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}
