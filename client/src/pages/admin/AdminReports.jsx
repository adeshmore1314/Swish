import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Flag } from 'lucide-react';
import { adminApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import usePaginated from '../../hooks/usePaginated';
import { EmptyState, ErrorState, LoadMore, Skeleton } from '../../components/ui';
import ReportRow from './ReportRow';
import ReviewModal from './ReviewModal';

// FR-09 / AC-06: review reports. Removing a post hides it from the feed.
export default function AdminReports() {
  const toast = useToast();
  const { refreshStats } = useOutletContext();
  const [status, setStatus] = useState('open');
  const [reviewing, setReviewing] = useState(null);

  const list = usePaginated(async (page) => {
    const d = await adminApi.reports({ status, page, limit: 10 });
    return { items: d.reports, hasMore: d.hasMore };
  }, [status]);

  function onDone(id, action) {
    list.reload();
    setReviewing(null);
    toast.success(action === 'remove' ? 'Post removed from the feed' : 'Report dismissed, post kept');
    refreshStats();
  }

  const tab = (value, label) => (
    <button type="button" role="tab" aria-selected={status === value} onClick={() => setStatus(value)}
      className={`min-h-11 px-4 font-medium ${status === value ? 'border-b-2 border-sage-600 text-sage-600' : 'text-ink-500 hover:text-ink-900'}`}>{label}</button>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="text-[24px] font-bold leading-8">Reports</h1>
      <div role="tablist" aria-label="Report status" className="flex border-b border-line">{tab('open', 'Open')}{tab('kept', 'Kept')}{tab('removed', 'Removed')}</div>
      {list.loading && <div className="space-y-2">{[1, 2, 3].map((n) => <Skeleton key={n} className="h-20 w-full" />)}</div>}
      {!list.loading && list.error && <ErrorState message={list.error} onRetry={list.reload} />}
      {!list.loading && !list.error && list.items.length === 0 && <EmptyState icon={Flag} title={`No ${status} reports`} text="Nothing to show here." />}
      <ul className="space-y-2">{list.items.map((r) => <ReportRow key={r._id} report={r} onReview={setReviewing} />)}</ul>
      <LoadMore hasMore={list.hasMore} loading={list.loadingMore} onClick={list.loadMore} />
      <ReviewModal report={reviewing} onClose={() => setReviewing(null)} onDone={onDone} />
    </div>
  );
}
