import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../services/api';
import AuthLayout from '../components/AuthLayout';
import { Button, Input } from '../components/ui';

// FR-01: Login. Wrong credentials, pending and suspended accounts all show a clear message.
export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    const next = {};
    if (!form.email.trim()) next.email = 'Enter your campus email';
    if (!form.password) next.password = 'Enter your password';
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const user = await login(form.email.trim(), form.password);
      navigate(location.state?.from || (user.role === 'admin' ? '/admin' : '/'), { replace: true });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-[24px] font-bold leading-8">Welcome back</h1>
      <p className="mt-1 text-ink-500">Log in with your campus account.</p>
      <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
        {formError && <p role="alert" className="rounded-control bg-danger-100 px-3 py-2 text-[14px] text-danger">{formError}</p>}
        <Input label="Campus email" type="email" autoComplete="email" icon={Mail} placeholder="you@campus.edu" value={form.email} onChange={set('email')} error={errors.email} />
        <Input label="Password" type={show ? 'text' : 'password'} autoComplete="current-password" icon={Lock} value={form.password} onChange={set('password')} error={errors.password}
          right={<button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="flex h-11 w-11 items-center justify-center rounded-control text-ink-500 hover:bg-canvas">{show ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}</button>} />
        <div className="-mt-2 text-right"><Link to="/forgot-password" className="text-[14px] font-medium text-sage-600 underline">Forgot password?</Link></div>
        <Button type="submit" loading={loading} className="w-full">Log in</Button>
      </form>
      <p className="mt-5 text-center text-ink-500">Don't have an account? <Link to="/register" className="font-medium text-sage-600 underline">Register</Link></p>
    </AuthLayout>
  );
}
