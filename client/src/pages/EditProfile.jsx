import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usersApi, getErrorMessage, getFieldErrors } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar, Button, Input, Select, Textarea } from '../components/ui';
import BackButton from '../components/BackButton';
import RecoveryEmailCard from '../components/RecoveryEmailCard';
import { YEAR_OPTIONS, validateImage } from '../utils/format';

// FR-02: edit name, photo, department, year and bio.
export default function EditProfile() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [form, setForm] = useState({ name: user.name, department: user.department || '', year: user.year || '', bio: user.bio || '' });
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!photo) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  function pick(file) {
    if (!file) return;
    const problem = validateImage(file);
    setErrors((e) => ({ ...e, profilePhoto: problem }));
    if (!problem) setPhoto(file);
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (form.name.trim().length < 2) { setErrors({ name: 'Enter your full name' }); return; }
    setLoading(true);
    setErrors({});
    try {
      const data = await usersApi.updateProfile({
        name: form.name.trim(), department: form.department.trim(), bio: form.bio.trim(),
        year: user.role === 'student' ? form.year : '', profilePhoto: photo,
      });
      updateUser(data.user);
      toast.success('Profile updated');
      navigate(`/profile/${user._id}`);
    } catch (err) {
      const fields = getFieldErrors(err);
      setErrors(Object.keys(fields).length ? fields : { form: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }

  const shown = preview ? { ...user, profilePhoto: preview } : user;

  return (
    <div className="mx-auto max-w-[640px]">
      <BackButton />
      <h1 className="mb-4 text-[24px] font-bold leading-8">Edit profile</h1>
      <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-card border border-line bg-surface p-4 shadow-card md:p-6">
        {errors.form && <p role="alert" className="rounded-control bg-danger-100 px-3 py-2 text-[14px] text-danger">{errors.form}</p>}
        <div className="flex items-center gap-4">
          {preview ? <img src={preview} alt="New profile photo preview" className="h-24 w-24 rounded-full object-cover" /> : <Avatar user={shown} size="lg" />}
          <div>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>Change photo</Button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-label="Choose profile photo" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
            <p className="mt-1 text-[13px] text-ink-500">JPG, PNG, WebP, max 5 MB</p>
            {errors.profilePhoto && <p role="alert" className="text-[13px] text-danger">{errors.profilePhoto}</p>}
          </div>
        </div>
        <Input label="Full name" value={form.name} onChange={set('name')} error={errors.name} />
        <Input label="Department" value={form.department} onChange={set('department')} error={errors.department} />
        {user.role === 'student' && (
          <Select label="Year" value={form.year} onChange={set('year')} error={errors.year}>
            <option value="">Select year</option>
            {YEAR_OPTIONS.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        )}
        <div>
          <Textarea label="Bio" rows={4} maxLength={300} value={form.bio} onChange={set('bio')} error={errors.bio} />
          <p className="mt-1 text-right text-[12px] text-ink-500">{form.bio.length}/300</p>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => navigate(-1)}>Cancel</Button>
          <Button type="submit" loading={loading}>Save changes</Button>
        </div>
      </form>
      <RecoveryEmailCard />
    </div>
  );
}
