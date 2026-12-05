import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { notificationsApi, postsApi, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useNotifications } from '../context/NotificationContext';
import usePaginated from '../hooks/usePaginated';
import BackButton from '../components/BackButton';
import NotificationItem from '../components/NotificationItem';
import PostDetailModal from '../components/PostDetailModal';
import { Button, EmptyState, ErrorState, LoadMore, Skeleton } from '../components/ui';

// FR-10: likes, comments and follows. Clicking marks the item read and opens the post or profile.
export default function Notifications() {
  const toast = useToast();
  const navigate = useNavigate();
  const { unread, setUnread, refreshUnread } = useNotifications();
  const [post, setPost] = useState(null);

  const list = usePaginated(async (page) => {
    const d = await notificationsApi.list({ page, limit: 20 });
    setUnread(d.unreadCount);
    return { items: d.notifications, hasMore: d.hasMore };
  }, []);

  async function open(n) {
    try {
      if (!n.read) {
        await notificationsApi.markRead(n._id);
        list.setItems((items) => items.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
        refreshUnread();
      }
      if (n.type === 'follow') navigate(`/profile/${n.sender._id}`);
      else if (n.post?._id && n.post.status === 'active') setPost((await postsApi.get(n.post._id)).post);
      else toast.error('This post is no longer available');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function markAll() {
    try {
      await notificationsApi.markAllRead();
      list.setItems((items) => items.map((x) => ({ ...x, read: true })));
      setUnread(0);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="mx-auto max-w-[640px] space-y-4">
      <BackButton />
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[24px] font-bold leading-8">Notifications</h1>
        {unread > 0 && <Button variant="secondary" onClick={markAll}>Mark all as read</Button>}
      </div>
      {list.loading && <div className="space-y-3">{[1, 2, 3].map((n) => <Skeleton key={n} className="h-16 w-full" />)}</div>}
      {!list.loading && list.error && <ErrorState message={list.error} onRetry={list.reload} />}
      {!list.loading && !list.error && list.items.length === 0 && <EmptyState icon={Bell} title="No notifications yet" text="You'll see likes, comments and new followers here." />}
      <ul className="space-y-2">{list.items.map((n) => <NotificationItem key={n._id} notification={n} onOpen={open} />)}</ul>
      <LoadMore hasMore={list.hasMore} loading={list.loadingMore} onClick={list.loadMore} />
      <PostDetailModal post={post} onClose={() => setPost(null)} />
    </div>
  );
}
