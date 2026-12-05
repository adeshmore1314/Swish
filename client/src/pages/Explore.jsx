import { useCallback, useEffect, useState } from 'react';
import { Compass, Users } from 'lucide-react';
import { exploreApi, getErrorMessage } from '../services/api';
import BackButton from '../components/BackButton';
import PostCard from '../components/PostCard';
import UserCard from '../components/UserCard';
import { EmptyState, ErrorState, PostSkeleton } from '../components/ui';

// FR-08: Trending posts and suggested people.
export default function Explore() {
  const [tab, setTab] = useState('trending');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    exploreApi.get().then(setData).catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  const tabBtn = (value, label) => (
    <button type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)}
      className={`min-h-11 px-4 font-medium ${tab === value ? 'border-b-2 border-sage-600 text-sage-600' : 'text-ink-500 hover:text-ink-900'}`}>{label}</button>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <BackButton />
      <h1 className="text-[24px] font-bold leading-8">Explore</h1>
      <div role="tablist" aria-label="Explore sections" className="flex border-b border-line">{tabBtn('trending', 'Trending')}{tabBtn('people', 'People')}</div>

      {loading && <div className="grid gap-4 md:grid-cols-2">{[1, 2].map((n) => <PostSkeleton key={n} />)}</div>}
      {!loading && error && <ErrorState message={error} onRetry={load} />}

      {!loading && !error && tab === 'trending' && (
        data.trendingPosts.length === 0
          ? <EmptyState icon={Compass} title="Nothing trending yet" text="Posts with the most likes will show up here." />
          : (
            <section aria-labelledby="trending-title">
              <h2 id="trending-title" className="mb-3 text-[18px] font-medium">Trending posts</h2>
              <div className="grid items-start gap-4 md:grid-cols-2">
                {data.trendingPosts.map((p, i) => <PostCard key={p._id} post={p} trending={i < 3} onRemoved={(id) => setData((d) => ({ ...d, trendingPosts: d.trendingPosts.filter((x) => x._id !== id) }))} />)}
              </div>
            </section>
          )
      )}

      {!loading && !error && tab === 'people' && (
        data.suggestedUsers.length === 0
          ? <EmptyState icon={Users} title="You're following everyone" text="New people will appear here as they join." />
          : (
            <section aria-labelledby="people-title">
              <h2 id="people-title" className="mb-3 text-[18px] font-medium">People you may know</h2>
              <div className="grid gap-3 md:grid-cols-2">{data.suggestedUsers.map((u) => <UserCard key={u._id} user={u} />)}</div>
            </section>
          )
      )}
    </div>
  );
}
