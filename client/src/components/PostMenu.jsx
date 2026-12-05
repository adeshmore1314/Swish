import { useState } from 'react';
import { Ellipsis, Flag, Pencil, Trash2, ShieldX } from 'lucide-react';
import { postsApi, reportsApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, ConfirmModal, Modal, Textarea } from './ui';

// "More" menu on a post. Owner: Edit/Delete. Admin: Remove. Everyone else: Report. Each asks first.
export default function PostMenu({ post, onUpdated, onRemoved }) {
  const { user: me } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState(null); // 'edit' | 'delete' | 'remove' | 'report'
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const isOwner = post.user._id === me._id;
  const isAdmin = me.role === 'admin';

  const items = isOwner
    ? [{ key: 'edit', label: 'Edit caption', icon: Pencil }, { key: 'delete', label: 'Delete', icon: Trash2, danger: true }]
    : isAdmin
      ? [{ key: 'remove', label: 'Remove post', icon: ShieldX, danger: true }]
      : [{ key: 'report', label: 'Report', icon: Flag }];

  function openDialog(key) {
    setOpen(false);
    setError('');
    setText(key === 'edit' ? post.caption || '' : '');
    setDialog(key);
  }

  async function run(fn, successMessage) {
    setBusy(true);
    setError('');
    try {
      await fn();
      toast.success(successMessage);
      setDialog(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const doDelete = () => run(async () => { await postsApi.remove(post._id); onRemoved?.(post._id); }, isOwner ? 'Post deleted' : 'Post removed');
  const doEdit = () => run(async () => { await postsApi.update(post._id, text.trim()); onUpdated?.({ caption: text.trim() }); }, 'Caption updated');
  const doReport = () => {
    if (text.trim().length < 3) { setError('Please give a short reason (at least 3 characters)'); return; }
    run(() => reportsApi.create(post._id, text.trim()), 'Report submitted. Thank you.');
  };

  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Post options" aria-haspopup="menu" aria-expanded={open}
        className="flex h-11 w-11 items-center justify-center rounded-control text-ink-500 hover:bg-canvas md:h-10 md:w-10">
        <Ellipsis size={20} aria-hidden="true" />
      </button>
      {open && (
        <>
          <button type="button" aria-label="Close menu" className="fixed inset-0 z-10 cursor-default" onClick={() => setOpen(false)} tabIndex={-1} />
          <div role="menu" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)} className="absolute right-0 z-20 mt-1 w-48 rounded-control border border-line bg-surface py-1 shadow-modal">
            {items.map(({ key, label, icon: Icon, danger }) => (
              <button key={key} role="menuitem" type="button" onClick={() => openDialog(key)}
                className={`flex min-h-11 w-full items-center gap-2 px-3 text-left hover:bg-canvas ${danger ? 'text-danger' : 'text-ink-900'}`}>
                <Icon size={18} aria-hidden="true" />{label}
              </button>
            ))}
          </div>
        </>
      )}

      <ConfirmModal open={dialog === 'delete' || dialog === 'remove'} destructive loading={busy}
        title={dialog === 'remove' ? 'Remove this post?' : 'Delete this post?'}
        message={error || (dialog === 'remove' ? 'The post will disappear from the feed for everyone.' : 'This permanently deletes your post, its comments and likes.')}
        confirmLabel={dialog === 'remove' ? 'Remove post' : 'Delete'} onConfirm={doDelete} onClose={() => setDialog(null)} />

      <Modal open={dialog === 'edit'} onClose={() => setDialog(null)} title="Edit caption">
        <Textarea label="Caption" rows={4} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} error={error} data-autofocus />
        <div className="mt-4 flex justify-end gap-2"><Button variant="ghost" onClick={() => setDialog(null)}>Cancel</Button><Button loading={busy} onClick={doEdit}>Save changes</Button></div>
      </Modal>

      <Modal open={dialog === 'report'} onClose={() => setDialog(null)} title="Report post">
        <Textarea label="Why are you reporting this post?" rows={3} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} error={error} data-autofocus />
        <div className="mt-4 flex justify-end gap-2"><Button variant="ghost" onClick={() => setDialog(null)}>Cancel</Button><Button variant="destructive" loading={busy} onClick={doReport}>Submit report</Button></div>
      </Modal>
    </div>
  );
}
