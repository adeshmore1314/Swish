import { useState } from 'react';
import { adminApi, getErrorMessage } from '../../services/api';
import { Avatar, Badge, Button, Modal } from '../../components/ui';
import { cld, timeAgo } from '../../utils/format';

// Review a report: Keep (dismiss) or Remove post (with a confirm step). FR-09, AC-06.
export default function ReviewModal({ report, onClose, onDone }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  async function act(action) {
    setBusy(action);
    setError('');
    try {
      await adminApi.reviewReport(report._id, action);
      onDone(report._id, action);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy('');
    }
  }

  const post = report?.post;
  return (
    <Modal open={Boolean(report)} onClose={onClose} title="Review report">
      {report && (
        <div className="space-y-4">
          {post ? (
            <div>
              <div className="mb-2 flex items-center gap-2"><Avatar user={post.user} size="sm" /><span className="font-medium">{post.user?.name}</span>{post.status === 'removed' && <Badge tone="danger">Removed</Badge>}</div>
              <img src={cld(post.imageUrl, 'f_auto,q_auto,w_800')} alt={post.caption || 'Reported post'} className="aspect-[4/3] w-full rounded-xl object-cover" />
              {post.caption && <p className="mt-2 break-words">{post.caption}</p>}
            </div>
          ) : <p className="text-ink-500">This post no longer exists.</p>}
          <dl className="space-y-1 rounded-control bg-canvas p-3 text-[14px]">
            <div className="flex gap-2"><dt className="font-medium">Reason:</dt><dd className="break-words">{report.reason}</dd></div>
            <div className="flex gap-2"><dt className="font-medium">Reported by:</dt><dd>{report.reporter?.name || 'Unknown'}</dd></div>
            <div className="flex gap-2"><dt className="font-medium">When:</dt><dd>{timeAgo(report.createdAt)}</dd></div>
          </dl>
          {error && <p role="alert" className="text-danger">{error}</p>}
          {confirming ? (
            <div className="rounded-control bg-danger-100 p-3">
              <p className="font-medium text-danger">Remove this post? It will vanish from every feed.</p>
              <div className="mt-3 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
                <Button variant="destructive" loading={busy === 'remove'} onClick={() => act('remove')}>Yes, remove post</Button>
              </div>
            </div>
          ) : (
            <div className="flex justify-end gap-2">
              <Button variant="secondary" loading={busy === 'keep'} onClick={() => act('keep')}>Keep</Button>
              <Button variant="destructive" onClick={() => setConfirming(true)}>Remove post</Button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
