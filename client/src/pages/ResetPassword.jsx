import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { authApi, getErrorMessage, getFieldErrors } from '../services/api';
import { useToast } from '../context/ToastContext';
import AuthLayout from '../components/AuthLayout';
import { Button, Input, buttonClass } from '../components/ui';

// Step 2: opened from the emailed link (/reset-password?token=...). Sets a new password.
export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!token) {
    return (
      <AuthLayout>
        <h1 className="text-[24px] font-bold leading-8">Reset link not valid</h1>
        <p role="alert" className="mt-3 rounded-control bg-danger-100 px-3 py-3 text-danger">This link is missing its token. Request a new reset link.</p>
        <Link to="/forgot-password" className={buttonClass('primary', 'mt-5 w-full')}>Request new link</Link>
      </AuthLayout>
    );
  }

  async function onSubmit(e) {
    e.preventDefault();
    const next = {};
    if (form.password.length < 8) next.password = 'Use at least 8 characters';
    else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) next.password = 'Include at least one letter and one number';
    if (form.confirm !== form.password) next.confirm = 'Passwords do not match';
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      await authApi.resetPassword(token, form.password);
      toast.success('Password updated. Log in with your new password.');
      navigate('/login', { replace: true });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-[24px] font-bold leading-8">Choose a new password</h1>
      <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
        {formError && <p role="alert" className="rounded-control bg-danger-100 px-3 py-2 text-[14px] text-danger">{formError} <Link to="/forgot-password" className="font-medium underline">Request a new link</Link></p>}
        <Input label="New password" type={show ? 'text' : 'password'} autoComplete="new-password" icon={Lock} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} error={errors.password}
          right={<button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="flex h-11 w-11 items-center justify-center rounded-control text-ink-500 hover:bg-canvas">{show ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}</button>} />
        <Input label="Confirm new password" type={show ? 'text' : 'password'} autoComplete="new-password" icon={Lock} value={form.confirm} onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))} error={errors.confirm} />
        <Button type="submit" loading={loading} className="w-full">Update password</Button>
      </form>
      <p className="mt-5 text-center text-ink-500"><Link to="/login" className="font-medium text-sage-600 underline">Back to login</Link></p>
    </AuthLayout>
  );
}
