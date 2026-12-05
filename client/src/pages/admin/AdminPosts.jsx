import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { adminApi, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import usePaginated from '../../hooks/usePaginated';
import { Badge, Button, ConfirmModal, EmptyState, ErrorState, LoadMore, Select, Skeleton, statusTone } from '../../components/ui';
import { cld, timeAgo } from '../../utils/format';

// FR-09: browse all posts and remove inappropriate ones.
export default function AdminPosts() {
  const toast = useToast();
  const { refreshStats } = useOutletContext();
  const [status, setStatus] = useState('active');
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const list = usePaginated(async (page) => {
    const d = await adminApi.posts({ status: status || undefined, page, limit: 10 });
    return { items: d.posts, hasMore: d.hasMore };
  }, [status]);

  async function remove() {
    setBusy(true);
    try {
      await adminApi.removePost(target._id);
      list.setItems((items) => (status === 'active' ? items.filter((p) => p._id !== target._id) : items.map((p) => (p._id === target._id ? { ...p, status: 'removed' } : p))));
      toast.success('Post removed from the feed');
      refreshStats();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
      setTarget(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[24px] font-bold leading-8">Posts</h1>
        <Select aria-label="Filter posts" value={status} onChange={(e) => setStatus(e.target.value)} className="w-44">
          <option value="active">Active</option><option value="removed">Removed</option><option value="">All</option>
        </Select>
      </div>
      {list.loading && <div className="space-y-2">{[1, 2, 3].map((n) => <Skeleton key={n} className="h-20 w-full" />)}</div>}
      {!list.loading && list.error && <ErrorState message={list.error} onRetry={list.reload} />}
      {!list.loading && !list.error && list.items.length === 0 && <EmptyState icon={FileText} title="No posts found" />}
      <ul className="space-y-2">
        {list.items.map((p) => (
          <li key={p._id} className="flex items-center gap-3 rounded-card border border-line bg-surface p-3 shadow-card">
            <img src={cld(p.imageUrl, 'f_auto,q_auto,w_160,h_160,c_fill')} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{p.user?.name || 'Unknown'}</p>
              <p className="truncate text-[13px] text-ink-500">{p.caption || 'No caption'}</p>
              <p className="text-[12px] text-ink-500">{timeAgo(p.createdAt)}</p>
            </div>
            <Badge tone={statusTone[p.status]} className="capitalize">{p.status}</Badge>
            {p.status === 'active' && <Button variant="ghost" className="!text-danger hover:!bg-danger-100" onClick={() => setTarget(p)}>Remove</Button>}
          </li>
        ))}
      </ul>
      <LoadMore hasMore={list.hasMore} loading={list.loadingMore} onClick={list.loadMore} />
      <ConfirmModal open={Boolean(target)} destructive loading={busy} title="Remove this post?" confirmLabel="Remove post"
        message="The post will disappear from the feed for everyone." onConfirm={remove} onClose={() => setTarget(null)} />
    </div>
  );
}
