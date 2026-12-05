import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { adminApi, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import usePaginated from '../../hooks/usePaginated';
import { Avatar, Badge, Button, ConfirmModal, EmptyState, ErrorState, LoadMore, Select, Skeleton, statusTone } from '../../components/ui';
import { Users } from 'lucide-react';

// FR-09: verify / suspend users. Table on md+, stacked cards on mobile.
export default function UserManagement({ initialStatus = '', limit = 10, compact = false }) {
  const toast = useToast();
  const { refreshStats } = useOutletContext();
  const [status, setStatus] = useState(initialStatus);
  const [suspendTarget, setSuspendTarget] = useState(null);
  const [busyId, setBusyId] = useState('');

  const list = usePaginated(async (page) => {
    const d = await adminApi.users({ status: status || undefined, page, limit });
    return { items: d.users, hasMore: d.hasMore };
  }, [status]);

  async function change(user, fn, message) {
    setBusyId(user._id);
    try {
      const d = await fn(user._id);
      list.setItems((items) => items.map((u) => (u._id === user._id ? d.user : u)));
      toast.success(message);
      refreshStats();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId('');
      setSuspendTarget(null);
    }
  }

  const actions = (u) => (
    <div className="flex flex-wrap gap-2">
      {u.verificationStatus !== 'verified' && <Button variant="secondary" loading={busyId === u._id} onClick={() => change(u, adminApi.verifyUser, `${u.name} verified`)}>{u.verificationStatus === 'suspended' ? 'Reinstate' : 'Verify'}</Button>}
      {u.verificationStatus !== 'suspended' && u.role !== 'admin' && <Button variant="ghost" className="!text-danger hover:!bg-danger-100" onClick={() => setSuspendTarget(u)}>Suspend</Button>}
    </div>
  );
  const who = (u) => (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar user={u} size="sm" />
      <div className="min-w-0"><Link to={`/profile/${u._id}`} className="block truncate font-medium">{u.name}</Link><p className="truncate text-[13px] text-ink-500">{u.email}</p></div>
    </div>
  );

  return (
    <section aria-labelledby="users-title" className="rounded-card border border-line bg-surface p-4 shadow-card md:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 id="users-title" className="text-[18px] font-medium">User management</h2>
        {compact
          ? <Link to="/admin/users" className="text-[14px] font-medium text-sage-600 underline">View all users</Link>
          : <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-44">
              <option value="">All users</option><option value="pending">Pending</option><option value="verified">Verified</option><option value="suspended">Suspended</option>
            </Select>}
      </div>

      {list.loading && <div className="space-y-2">{[1, 2, 3].map((n) => <Skeleton key={n} className="h-14 w-full" />)}</div>}
      {!list.loading && list.error && <ErrorState message={list.error} onRetry={list.reload} />}
      {!list.loading && !list.error && list.items.length === 0 && <EmptyState icon={Users} title="No users found" text="Try a different filter." />}

      {!list.loading && list.items.length > 0 && (
        <>
          <table className="hidden w-full text-left md:table">
            <thead><tr className="text-[13px] font-medium text-ink-500"><th className="pb-2">User</th><th className="pb-2">Role</th><th className="pb-2">Status</th><th className="pb-2">Actions</th></tr></thead>
            <tbody>
              {list.items.map((u) => (
                <tr key={u._id} className="h-14 border-t border-line">
                  <td className="max-w-[240px] pr-3">{who(u)}</td>
                  <td className="pr-3"><Badge className="capitalize">{u.role}</Badge></td>
                  <td className="pr-3"><Badge tone={statusTone[u.verificationStatus]} className="capitalize">{u.verificationStatus}</Badge></td>
                  <td className="py-2">{actions(u)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="space-y-3 md:hidden">
            {list.items.map((u) => (
              <li key={u._id} className="space-y-3 rounded-control border border-line p-3">
                {who(u)}
                <div className="flex gap-2"><Badge className="capitalize">{u.role}</Badge><Badge tone={statusTone[u.verificationStatus]} className="capitalize">{u.verificationStatus}</Badge></div>
                {actions(u)}
              </li>
            ))}
          </ul>
        </>
      )}
      {!compact && <LoadMore hasMore={list.hasMore} loading={list.loadingMore} onClick={list.loadMore} />}

      <ConfirmModal open={Boolean(suspendTarget)} destructive title="Suspend this user?" confirmLabel="Suspend"
        message={`${suspendTarget?.name || 'This user'} will no longer be able to log in or use Swish.`}
        loading={Boolean(busyId)} onClose={() => setSuspendTarget(null)}
        onConfirm={() => change(suspendTarget, adminApi.suspendUser, `${suspendTarget.name} suspended`)} />
    </section>
  );
}
