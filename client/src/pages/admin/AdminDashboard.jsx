import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Clock, FileText, Flag, Users } from 'lucide-react';
import { adminApi, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { buttonClass, EmptyState, ErrorState, Skeleton } from '../../components/ui';
import ReportRow from './ReportRow';
import ReviewModal from './ReviewModal';
import UserManagement from './UserManagement';

const STAT_CARDS = [
  { key: 'totalUsers', label: 'Total users', icon: Users, tint: 'bg-sage-50 text-sage-600' },
  { key: 'totalPosts', label: 'Total posts', icon: FileText, tint: 'bg-sage-50 text-sage-600' },
  { key: 'openReports', label: 'Reported posts', icon: Flag, tint: 'bg-danger-100 text-danger' },
  { key: 'pendingVerifications', label: 'Pending verifications', icon: Clock, tint: 'bg-sand-100 text-sand-700' },
];

// FR-09: stat cards, recent reports, user management, quick actions.
export default function AdminDashboard() {
  const toast = useToast();
  const { stats, refreshStats } = useOutletContext();
  const [reports, setReports] = useState(null);
  const [error, setError] = useState('');
  const [reviewing, setReviewing] = useState(null);

  const loadReports = useCallback(() => {
    setError('');
    adminApi.reports({ status: 'open', limit: 5 }).then((d) => setReports(d.reports)).catch((e) => setError(getErrorMessage(e)));
  }, []);
  useEffect(() => { loadReports(); }, [loadReports]);

  function onDone(id, action) {
    setReports((r) => r.filter((x) => x._id !== id));
    setReviewing(null);
    toast.success(action === 'remove' ? 'Post removed from the feed' : 'Report dismissed, post kept');
    refreshStats();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <h1 className="sr-only">Admin Dashboard</h1>
      <section aria-label="Statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {STAT_CARDS.map(({ key, label, icon: Icon, tint }) => (
          <div key={key} className="rounded-card border border-line bg-surface p-4 shadow-card">
            <span className={`flex h-10 w-10 items-center justify-center rounded-full ${tint}`}><Icon size={20} aria-hidden="true" /></span>
            {stats ? <p className="mt-3 text-[24px] font-bold leading-8">{stats[key]}</p> : <Skeleton className="mt-3 h-8 w-16" />}
            <p className="text-[13px] text-ink-500">{label}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="recent-reports" className="space-y-3">
        <div className="flex items-center justify-between"><h2 id="recent-reports" className="text-[18px] font-medium">Recent reports</h2><Link to="/admin/reports" className="text-[14px] font-medium text-sage-600 underline">View all</Link></div>
        {error && <ErrorState message={error} onRetry={loadReports} />}
        {!error && !reports && <Skeleton className="h-20 w-full" />}
        {reports && reports.length === 0 && <EmptyState icon={Flag} title="No open reports" text="Reported posts will appear here for review." />}
        <ul className="space-y-2">{reports?.map((r) => <ReportRow key={r._id} report={r} onReview={setReviewing} />)}</ul>
      </section>

      <UserManagement compact limit={5} />

      <section aria-labelledby="quick-actions" className="rounded-card border border-line bg-surface p-4 shadow-card md:p-5">
        <h2 id="quick-actions" className="mb-3 text-[18px] font-medium">Quick actions</h2>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/posts" className={buttonClass('secondary')}>Remove post</Link>
          <Link to="/admin/users?status=pending" className={buttonClass('secondary')}>Verify user</Link>
          <Link to="/admin/reports" className={buttonClass('secondary')}>View reports</Link>
        </div>
      </section>

      <ReviewModal report={reviewing} onClose={() => setReviewing(null)} onDone={onDone} />
    </div>
  );
}
