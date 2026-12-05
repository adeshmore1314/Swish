import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { validateImage } from '../utils/format';

// Click, keyboard or drag-and-drop image picker with preview (FR-03, FR-11).
export default function ImageDropzone({ file, onChange, disabled = false }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState('');

  useEffect(() => {
    if (!file) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pick(f) {
    if (!f) return;
    const problem = validateImage(f);
    setError(problem);
    if (!problem) onChange(f);
  }

  if (file) {
    return (
      <div className="relative">
        <img src={preview} alt="Selected upload preview" className="max-h-80 w-full rounded-xl object-cover" />
        <button type="button" disabled={disabled} onClick={() => { onChange(null); setError(''); }} aria-label="Remove image"
          className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-ink-900/70 text-white hover:bg-ink-900 md:h-9 md:w-9">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <button type="button" disabled={disabled} onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files?.[0]); }}
        className={`flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-sage-500 px-4 py-10 text-center transition-colors ${dragging ? 'bg-sage-50' : 'bg-surface hover:bg-sage-50'}`}>
        <ImagePlus size={32} className="text-sage-600" aria-hidden="true" />
        <span className="font-medium">Click to upload image or drag and drop</span>
        <span className="text-[13px] text-ink-500">JPG, PNG, WebP, max 5 MB</span>
      </button>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-label="Choose an image" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
      {error && <p role="alert" className="mt-2 text-[13px] text-danger">{error}</p>}
    </div>
  );
}
