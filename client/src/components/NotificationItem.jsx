import { Heart, MessageCircle, ShieldX, UserPlus } from 'lucide-react';
import { Avatar } from './ui';
import FollowButton from './FollowButton';
import { cld, timeAgo } from '../utils/format';

const COPY = {
  like: { text: 'liked your post', icon: Heart },
  comment: { text: 'commented on your post', icon: MessageCircle },
  follow: { text: 'started following you', icon: UserPlus },
  comment_removed: { text: 'An admin removed a comment on your post', icon: ShieldX },
};

// One row in the notifications list (FR-10). Unread rows are tinted and marked.
// "started following you" rows carry a Follow back button, so the row itself is not one big button.
export default function NotificationItem({ notification: n, onOpen }) {
  const { text, icon: Icon } = COPY[n.type];
  const removed = n.type === 'comment_removed';
  return (
    <li className={`flex items-center gap-2 rounded-card border border-line p-3 shadow-card ${n.read ? 'bg-surface' : 'bg-sage-50'}`}>
      <button type="button" onClick={() => onOpen(n)} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-control text-left hover:opacity-80">
        <Avatar user={n.sender} />
        <span className="min-w-0 flex-1">
          <span className="flex items-start gap-1.5 break-words">
            <Icon size={16} className="mt-1 shrink-0 text-sage-600" aria-hidden="true" />
            <span>
              {removed ? text : <><span className="font-medium">{n.sender.name}</span> {text}</>}
              {removed && n.commentText && <span className="text-ink-500">: "{n.commentText}"</span>}
            </span>
          </span>
          <span className="block text-[13px] text-ink-500">{timeAgo(n.createdAt)}{!n.read && <span className="sr-only"> (unread)</span>}</span>
        </span>
        {n.post?.imageUrl && <img src={cld(n.post.imageUrl, 'f_auto,q_auto,w_160,h_160,c_fill')} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />}
        {!n.read && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-sand-500" aria-hidden="true" />}
      </button>
      {n.type === 'follow' && <FollowButton userId={n.sender._id} isFollowing={Boolean(n.senderIsFollowing)} followsYou />}
    </li>
  );
}
