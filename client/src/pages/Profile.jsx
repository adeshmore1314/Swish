import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BadgeCheck, ImageOff } from 'lucide-react';
import { usersApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import usePaginated from '../hooks/usePaginated';
import BackButton from '../components/BackButton';
import FollowButton from '../components/FollowButton';
import UserCard from '../components/UserCard';
import PostDetailModal from '../components/PostDetailModal';
import { Avatar, Badge, EmptyState, ErrorState, LoadMore, Modal, Skeleton, Spinner, buttonClass } from '../components/ui';
import { cld, subtitle } from '../utils/format';

// FR-02, FR-07, AC-05: profile header, counts, follow button and posts grid.
export default function Profile() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [relation, setRelation] = useState(null); // 'followers' | 'following'
  const [selected, setSelected] = useState(null);

  const loadProfile = useCallback(() => {
    setLoading(true);
    setError('');
    usersApi.get(id).then((d) => setProfile(d.user)).catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false));
  }, [id]);
  useEffect(() => { loadProfile(); }, [loadProfile]);

  const posts = usePaginated(async (page) => {
    const d = await usersApi.posts(id, { page, limit: 12 });
    return { items: d.posts, hasMore: d.hasMore };
  }, [id]);

  if (loading) return <div className="mx-auto max-w-[640px] space-y-4"><BackButton /><Skeleton className="h-36 w-full" /><Skeleton className="h-6 w-1/2" /><Skeleton className="h-20 w-full" /></div>;
  if (error) return <div className="mx-auto max-w-[640px] space-y-4"><BackButton /><ErrorState message={error} onRetry={loadProfile} /></div>;

  const isSelf = profile._id === me._id;
  const count = (value, label, onClick) => (
    <button type="button" onClick={onClick} disabled={!onClick} className="min-h-11 flex-1 rounded-control px-2 text-center enabled:hover:bg-canvas">
      <span className="block text-[18px] font-bold leading-6">{value}</span>
      <span className="block text-[12px] font-medium text-ink-500">{label}</span>
    </button>
  );

  return (
    <div className="mx-auto max-w-[640px] space-y-5">
      <BackButton className="!mb-[-0.5rem]" />
      <section aria-labelledby="profile-name" className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
        <div className="h-24 bg-sage-500 md:h-36" aria-hidden="true" />
        <div className="px-4 pb-5 md:px-6">
          <div className="-mt-12 flex items-end justify-between md:-mt-[60px]">
            <Avatar user={profile} size="lg" className="ring-4 ring-surface" />
            <div className="pb-1">
              {isSelf
                ? <Link to="/profile/edit" className={buttonClass('secondary')}>Edit Profile</Link>
                : <FollowButton key={profile._id} userId={profile._id} isFollowing={profile.isFollowing} followsYou={profile.followsYou} onChange={(r) => setProfile((p) => ({ ...p, isFollowing: r.isFollowing, followersCount: r.followersCount }))} />}
            </div>
          </div>
          <h1 id="profile-name" className="mt-3 flex items-center gap-1.5 text-[24px] font-bold leading-8">
            {profile.name}
            {profile.verificationStatus === 'verified' && <BadgeCheck size={22} className="text-sage-600" aria-label="Verified" />}
          </h1>
          <p className="text-[13px] text-ink-500">{subtitle(profile)}</p>
          <Badge tone="verified" className="mt-2 capitalize">{profile.role}</Badge>
          {profile.followsYou && !isSelf && <Badge className="ml-2 mt-2">Follows you</Badge>}
          {profile.bio && <p className="mt-3 whitespace-pre-wrap break-words">{profile.bio}</p>}
          <div className="mt-4 flex border-t border-line pt-3">
            {count(profile.postsCount, 'Posts')}
            {count(profile.followersCount, 'Followers', () => setRelation('followers'))}
            {count(profile.followingCount, 'Following', () => setRelation('following'))}
          </div>
        </div>
      </section>

      <section aria-labelledby="posts-title">
        <h2 id="posts-title" className="mb-3 text-[18px] font-medium">Posts</h2>
        {posts.loading && <div className="grid grid-cols-2 gap-1 min-[400px]:grid-cols-3">{[1, 2, 3].map((n) => <Skeleton key={n} className="aspect-square" />)}</div>}
        {!posts.loading && posts.error && <ErrorState message={posts.error} onRetry={posts.reload} />}
        {!posts.loading && !posts.error && posts.items.length === 0 && <EmptyState icon={ImageOff} title="No posts yet" text={isSelf ? 'Share your first photo with campus.' : 'Nothing shared yet.'} action={isSelf && <Link to="/create" className={buttonClass('primary')}>Create post</Link>} />}
        <ul className="grid grid-cols-2 gap-1 min-[400px]:grid-cols-3 md:gap-2">
          {posts.items.map((p) => (
            <li key={p._id}>
              <button type="button" onClick={() => setSelected(p)} className="block aspect-square w-full overflow-hidden rounded-xl bg-canvas" aria-label={`Open post: ${p.caption || 'photo'}`}>
                <img src={cld(p.imageUrl, 'f_auto,q_auto,w_400,h_400,c_fill')} alt={p.caption || `Post by ${p.user.name}`} loading="lazy" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
        <LoadMore hasMore={posts.hasMore} loading={posts.loadingMore} onClick={posts.loadMore} />
      </section>

      <RelationList userId={profile._id} type={relation} onClose={() => setRelation(null)} />
      <PostDetailModal post={selected} onClose={() => setSelected(null)}
        onRemoved={(pid) => { posts.setItems((items) => items.filter((x) => x._id !== pid)); setProfile((p) => ({ ...p, postsCount: Math.max(0, p.postsCount - 1) })); }} />
    </div>
  );
}

// Followers / Following dialog
function RelationList({ userId, type, onClose }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!type) return;
    setLoading(true);
    setError('');
    const call = type === 'followers' ? usersApi.followers : usersApi.following;
    call(userId).then((d) => setUsers(d.users)).catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false));
  }, [type, userId]);

  return (
    <Modal open={Boolean(type)} onClose={onClose} title={type === 'followers' ? 'Followers' : 'Following'}>
      {loading && <div className="flex justify-center py-6"><Spinner /></div>}
      {error && <p role="alert" className="text-danger">{error}</p>}
      {!loading && !error && users.length === 0 && <p className="py-4 text-center text-ink-500">Nobody here yet.</p>}
      <div className="space-y-2">{users.map((u) => <UserCard key={u._id} user={u} />)}</div>
    </Modal>
  );
}
