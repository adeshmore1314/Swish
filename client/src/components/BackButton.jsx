import { ArrowLeft } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

// Goes back to the page the user came from. If the page was opened directly (a shared link,
// a refresh in a new tab) there is no history to return to, so it goes to `fallback` instead.
export default function BackButton({ fallback = '/', label = 'Back', compact = false, className = '' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const canGoBack = location.key !== 'default'; // "default" = first page opened in this tab

  return (
    <button type="button" onClick={() => (canGoBack ? navigate(-1) : navigate(fallback, { replace: true }))}
      className={`-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-control px-2 font-medium text-ink-500 transition-colors hover:bg-surface hover:text-ink-900 ${className}`}>
      <ArrowLeft size={20} aria-hidden="true" />
      <span className={compact ? 'sr-only sm:not-sr-only' : ''}>{label}</span>
    </button>
  );
}
