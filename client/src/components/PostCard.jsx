import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Heart, MessageCircle, TrendingUp } from 'lucide-react';
import { postsApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar, Badge } from './ui';
import PostMenu from './PostMenu';
import CommentList from './CommentList';
import { cld, subtitle, timeAgo } from '../utils/format';

// One post: author, caption, image, like + comment (FR-03 to FR-06). Counts come from stored data.
export default function PostCard({ post: initial, onRemoved, trending = false }) {
  const { user: me } = useAuth();
  const toast = useToast();
  const [post, setPost] = useState(initial);
  const [showComments, setShowComments] = useState(false);
  const [liking, setLiking] = useState(false);
  const [popKey, setPopKey] = useState(0);

  const liked = post.likes.includes(me._id);

  // Optimistic like with rollback; the server response is the final truth (AC-03).
  async function toggleLike() {
    if (liking) return;
    setLiking(true);
    const previous = post.likes;
    setPost((p) => ({ ...p, likes: liked ? previous.filter((id) => id !== me._id) : [...previous, me._id] }));
    if (!liked) setPopKey((k) => k + 1);
    try {
      const res = await postsApi.like(post._id);
      setPost((p) => ({ ...p, likes: res.likes }));
    } catch (err) {
      setPost((p) => ({ ...p, likes: previous }));
      toast.error(getErrorMessage(err));
    } finally {
      setLiking(false);
    }
  }

  return (
    <article className="rounded-card border border-line bg-surface p-4 shadow-card md:p-5">
      <header className="flex items-center gap-3">
        <Link to={`/profile/${post.user._id}`} aria-label={`${post.user.name}'s profile`}><Avatar user={post.user} /></Link>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 font-medium">
            <Link to={`/profile/${post.user._id}`} className="truncate">{post.user.name}</Link>
            {post.user.verificationStatus === 'verified' && <BadgeCheck size={16} className="shrink-0 text-sage-600" aria-label="Verified" />}
            {trending && <Badge tone="pending" className="ml-1"><TrendingUp size={12} aria-hidden="true" />Trending</Badge>}
          </p>
          <p className="truncate text-[13px] text-ink-500">{[subtitle(post.user), timeAgo(post.createdAt)].filter(Boolean).join(' · ')}</p>
        </div>
        <PostMenu post={post} onUpdated={(patch) => setPost((p) => ({ ...p, ...patch }))} onRemoved={onRemoved} />
      </header>

      {post.caption && <p className="mt-3 whitespace-pre-wrap break-words">{post.caption}</p>}

      <img src={cld(post.imageUrl, 'f_auto,q_auto,w_800')} alt={post.caption || `Post by ${post.user.name}`} loading="lazy"
        className="mt-3 aspect-[4/3] w-full rounded-xl bg-canvas object-cover" />

      <footer className="mt-3 flex items-center gap-2">
        <button type="button" onClick={toggleLike} aria-pressed={liked} aria-label={liked ? 'Unlike' : 'Like'}
          className="flex min-h-11 items-center gap-1.5 rounded-control px-2 text-ink-500 hover:bg-canvas">
          <Heart key={popKey} size={22} aria-hidden="true" className={liked ? 'pop fill-danger text-danger' : ''} />
          <span className="text-[14px] font-medium" aria-label={`${post.likes.length} likes`}>{post.likes.length}</span>
        </button>
        <button type="button" onClick={() => setShowComments((s) => !s)} aria-expanded={showComments} aria-label="Comments"
          className="flex min-h-11 items-center gap-1.5 rounded-control px-2 text-ink-500 hover:bg-canvas">
          <MessageCircle size={22} aria-hidden="true" />
          <span className="text-[14px] font-medium" aria-label={`${post.commentCount} comments`}>{post.commentCount}</span>
        </button>
      </footer>

      {showComments && (
        <div className="mt-2">
          <CommentList postId={post._id} postOwnerId={post.user._id} onCountChange={(n) => setPost((p) => ({ ...p, commentCount: n }))} />
        </div>
      )}
    </article>
  );
}
