import { Link } from 'react-router-dom';
import { Avatar } from './ui';
import FollowButton from './FollowButton';
import { subtitle } from '../utils/format';

export default function UserCard({ user, onFollowChange }) {
  return (
    <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-3 shadow-card">
      <Link to={`/profile/${user._id}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar user={user} />
        <span className="min-w-0">
          <span className="block truncate font-medium">{user.name}</span>
          <span className="block truncate text-[13px] text-ink-500">{subtitle(user) || user.role}</span>
        </span>
      </Link>
      <FollowButton userId={user._id} isFollowing={user.isFollowing} followsYou={user.followsYou} onChange={onFollowChange} />
    </div>
  );
}
