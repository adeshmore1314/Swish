import { useState } from 'react';
import { usersApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button } from './ui';

// Follow / Follow back / Following toggle (FR-07). "Follow back" shows when that person already follows you.
// onChange receives the server's new { isFollowing, followersCount }.
export default function FollowButton({ userId, isFollowing: initial = false, followsYou = false, onChange, className = '' }) {
  const { user: me } = useAuth();
  const toast = useToast();
  const [following, setFollowing] = useState(initial);
  const [busy, setBusy] = useState(false);
  if (me._id === userId) return null;

  async function toggle() {
    setBusy(true);
    try {
      const res = following ? await usersApi.unfollow(userId) : await usersApi.follow(userId);
      setFollowing(res.isFollowing);
      onChange?.(res);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant={following ? 'secondary' : 'primary'} loading={busy} onClick={toggle} aria-pressed={following} className={className}>
      {following ? 'Following' : followsYou ? 'Follow back' : 'Follow'}
    </Button>
  );
}
