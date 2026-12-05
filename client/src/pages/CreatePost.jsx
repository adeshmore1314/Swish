import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, X } from 'lucide-react';
import { postsApi, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar, Button, Textarea } from '../components/ui';
import ImageDropzone from '../components/ImageDropzone';
import { subtitle } from '../utils/format';

const MAX_CAPTION = 500;

// FR-03 + FR-11: publish an image with a caption. Desktop = modal over dimmed page, mobile = full screen.
export default function CreatePost() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [caption, setCaption] = useState('');
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const close = () => (window.history.length > 1 ? navigate(-1) : navigate('/'));

  async function onSubmit(e) {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError('');
    setProgress(0);
    try {
      await postsApi.create({ image: file, caption: caption.trim() }, setProgress);
      toast.success('Post published');
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex bg-canvas md:items-center md:justify-center md:bg-ink-900/45 md:p-4"
      onKeyDown={(e) => e.key === 'Escape' && !loading && close()}>
      <form onSubmit={onSubmit} role="dialog" aria-modal="true" aria-labelledby="create-title"
        className="flex h-full w-full flex-col bg-surface md:h-auto md:max-h-[92dvh] md:max-w-[560px] md:rounded-card md:shadow-modal">
        <div className="flex items-center gap-2 border-b border-line px-2 py-2 pt-[calc(0.5rem+env(safe-area-inset-top))] md:px-4 md:pt-3">
          <button type="button" onClick={close} aria-label="Go back" className="flex h-11 w-11 items-center justify-center rounded-control hover:bg-canvas md:hidden"><ArrowLeft size={22} aria-hidden="true" /></button>
          <h1 id="create-title" className="flex-1 text-[18px] font-medium">Create Post</h1>
          <button type="button" onClick={close} aria-label="Close" className="hidden h-10 w-10 items-center justify-center rounded-control text-ink-500 hover:bg-canvas md:flex"><X size={20} aria-hidden="true" /></button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <div className="flex items-center gap-3">
            <Avatar user={user} />
            <div><p className="font-medium">{user.name}</p><p className="text-[13px] text-ink-500">{subtitle(user) || user.role}</p></div>
          </div>

          <div>
            <Textarea label="Caption" rows={4} maxLength={MAX_CAPTION} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Write a caption" disabled={loading} />
            <p className={`mt-1 text-right text-[12px] font-medium ${caption.length >= MAX_CAPTION ? 'text-danger' : 'text-ink-500'}`} aria-live="polite">{caption.length}/{MAX_CAPTION}</p>
          </div>

          <ImageDropzone file={file} onChange={setFile} disabled={loading} />

          {loading && (
            <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Upload progress" className="h-2 overflow-hidden rounded-full bg-line">
              <div className="h-full bg-sage-500 transition-[width]" style={{ width: `${progress}%` }} />
            </div>
          )}
          {error && <p role="alert" className="rounded-control bg-danger-100 px-3 py-2 text-[14px] text-danger">{error}</p>}
        </div>

        <div className="border-t border-line p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <Button type="submit" loading={loading} disabled={!file} className="w-full">Post</Button>
        </div>
      </form>
    </div>
  );
}
