import { Modal } from './ui';
import PostCard from './PostCard';

// Opens a single post (profile grid, notifications) in a dialog.
export default function PostDetailModal({ post, onClose, onRemoved }) {
  return (
    <Modal open={Boolean(post)} onClose={onClose} title="Post" className="sm:max-w-[600px]">
      {post && <PostCard post={post} onRemoved={(id) => { onRemoved?.(id); onClose(); }} />}
    </Modal>
  );
}
