import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Trash2 } from 'lucide-react';
import { commentsApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar, Button, ConfirmModal, Spinner } from './ui';
import { timeAgo } from '../utils/format';

// Loads, adds and deletes comments for one post (FR-06, AC-04).
export default function CommentList({ postId, postOwnerId, onCountChange }) {
  const { user: me } = useAuth();
  const toast = useToast();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [target, setTarget] = useState(null); // comment waiting for delete confirmation
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    commentsApi.list(postId)
      .then((d) => { if (active) setComments(d.comments); })
      .catch((e) => { if (active) setError(getErrorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [postId]);

  async function submit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const { comment, commentCount } = await commentsApi.create(postId, text.trim());
      setComments((c) => [...c, comment]);
      onCountChange?.(commentCount);
      setText('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  // Who may delete: the comment's author, the post owner (any comment on their post), or an admin.
  const canDelete = (c) => c.user._id === me._id || postOwnerId === me._id || me.role === 'admin';

  function confirmText(c) {
    if (c.user._id === me._id) return 'Delete your comment?';
    if (postOwnerId === me._id) return 'Remove this comment from your post?';
    return 'Remove this comment? The post owner will be notified.';
  }

  async function remove() {
    setDeleting(true);
    try {
      const { commentCount } = await commentsApi.remove(target._id);
      setComments((c) => c.filter((x) => x._id !== target._id));
      onCountChange?.(commentCount);
      toast.success('Comment deleted');
      setTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="border-t border-line pt-3">
      {loading && <div className="flex justify-center py-3"><Spinner /></div>}
      {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
      {!loading && !error && comments.length === 0 && <p className="py-2 text-[13px] text-ink-500">No comments yet. Start the conversation.</p>}
      <ul className="space-y-3">
        {comments.map((c) => (
          <li key={c._id} className="flex gap-2">
            <Link to={`/profile/${c.user._id}`} aria-label={`${c.user.name}'s profile`}><Avatar user={c.user} size="sm" /></Link>
            <div className="min-w-0 flex-1 rounded-control bg-canvas px-3 py-2">
              <p className="text-[13px]"><Link to={`/profile/${c.user._id}`} className="font-medium">{c.user.name}</Link> <span className="text-ink-500">· {timeAgo(c.createdAt)}</span></p>
              <p className="break-words">{c.text}</p>
            </div>
            {canDelete(c) && (
              <button type="button" onClick={() => setTarget(c)} aria-label="Delete comment" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-ink-400 hover:bg-danger-100 hover:text-danger md:h-9 md:w-9">
                <Trash2 size={18} aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="mt-3 flex items-center gap-2">
        <label htmlFor={`comment-${postId}`} className="sr-only">Write a comment</label>
        <input id={`comment-${postId}`} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Write a comment"
          className="h-11 min-w-0 flex-1 rounded-control border border-line bg-surface px-3 text-[15px] placeholder:text-ink-400" />
        <Button type="submit" loading={sending} disabled={!text.trim()} aria-label="Send comment"><Send size={18} aria-hidden="true" /></Button>
      </form>
      <ConfirmModal open={Boolean(target)} destructive loading={deleting} title="Delete comment" confirmLabel="Delete"
        message={target ? confirmText(target) : ''} onConfirm={remove} onClose={() => setTarget(null)} />
    </div>
  );
}
