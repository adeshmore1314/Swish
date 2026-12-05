import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Image as ImageIcon, Newspaper } from 'lucide-react';
import { exploreApi, postsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import usePaginated from '../hooks/usePaginated';
import PostCard from '../components/PostCard';
import UserCard from '../components/UserCard';
import { Avatar, ErrorState, EmptyState, LoadMore, PostSkeleton, buttonClass } from '../components/ui';

// FR-04: Home feed. "Following" = you + people you follow. "Campus" = everyone verified.
export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [scope, setScope] = useState('network');
  const [suggested, setSuggested] = useState([]);

  const feed = usePaginated(async (page) => {
    const d = await postsApi.feed({ scope, page, limit: 10 });
    return { items: d.posts, hasMore: d.hasMore };
  }, [scope]);

  useEffect(() => {
    exploreApi.get().then((d) => setSuggested(d.suggestedUsers.slice(0, 3))).catch(() => {});
  }, []);

  const tab = (value, label) => (
    <button type="button" role="tab" aria-selected={scope === value} onClick={() => setScope(value)}
      className={`min-h-11 px-4 font-medium ${scope === value ? 'border-b-2 border-sage-600 text-sage-600' : 'text-ink-500 hover:text-ink-900'}`}>{label}</button>
  );

  return (
    <div className="mx-auto grid max-w-[1000px] gap-6 lg:grid-cols-[minmax(0,640px)_320px] lg:justify-center">
      <section aria-labelledby="feed-title" className="min-w-0 space-y-4">
        <h1 id="feed-title" className="sr-only">Home feed</h1>

        <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-3 shadow-card md:p-4">
          <Avatar user={user} />
          <button type="button" onClick={() => navigate('/create')} className="min-h-11 flex-1 rounded-control bg-canvas px-4 text-left text-ink-500 hover:bg-sage-50">What's on your mind?</button>
          <Link to="/create" className={buttonClass('secondary')} aria-label="Add a photo"><ImageIcon size={20} aria-hidden="true" /><span className="hidden sm:inline">Photo</span></Link>
        </div>

        <div role="tablist" aria-label="Feed" className="flex border-b border-line">{tab('network', 'Following')}{tab('campus', 'Campus')}</div>

        {feed.loading && [1, 2].map((n) => <PostSkeleton key={n} />)}
        {!feed.loading && feed.error && <ErrorState message={feed.error} onRetry={feed.reload} />}
        {!feed.loading && !feed.error && feed.items.length === 0 && (
          <EmptyState icon={Newspaper} title="No posts yet" text="Follow people or share the first post."
            action={<Link to="/create" className={buttonClass('primary')}>Create post</Link>} />
        )}
        {!feed.loading && feed.items.map((post) => (
          <PostCard key={post._id} post={post} onRemoved={(id) => feed.setItems((items) => items.filter((p) => p._id !== id))} />
        ))}
        <LoadMore hasMore={feed.hasMore} loading={feed.loadingMore} onClick={feed.loadMore} />
      </section>

      <aside aria-label="Suggested people" className="hidden lg:block">
        <div className="sticky top-4 space-y-3">
          <h2 className="text-[18px] font-medium">Suggested for you</h2>
          {suggested.length === 0 && <p className="text-[13px] text-ink-500">No suggestions right now.</p>}
          {suggested.map((u) => <UserCard key={u._id} user={u} />)}
        </div>
      </aside>
    </div>
  );
}
