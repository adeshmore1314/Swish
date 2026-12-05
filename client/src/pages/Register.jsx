import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage, getFieldErrors } from '../services/api';
import AuthLayout from '../components/AuthLayout';
import { Button, Input, Select } from '../components/ui';
import { YEAR_OPTIONS } from '../utils/format';

// FR-01 / AC-01: only campus emails can register. Accounts may need admin verification.
export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', recoveryEmail: '', role: 'student', department: '', year: '' });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  function validate() {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Enter a valid campus email';
    if (!/^\S+@\S+\.\S+$/.test(form.recoveryEmail.trim())) next.recoveryEmail = 'Enter a valid recovery email';
    else if (form.recoveryEmail.trim().toLowerCase() === form.email.trim().toLowerCase()) next.recoveryEmail = 'Use a different email from your campus email';
    if (form.password.length < 8) next.password = 'Use at least 8 characters';
    else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) next.password = 'Include at least one letter and one number';
    return next;
  }

  async function onSubmit(e) {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const payload = { ...form, name: form.name.trim(), email: form.email.trim(), recoveryEmail: form.recoveryEmail.trim(), year: form.role === 'student' ? form.year : '' };
      const data = await register(payload);
      toast.success(data.recoveryMailSent
        ? `We sent a verification link to ${data.user.recoveryEmailMasked}. Verify it to enable password reset.`
        : 'Account created, but the recovery email could not be sent. Resend it from Edit profile.');
      if (data.token) navigate('/', { replace: true });
      else setPending(true);
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (pending) {
    return (
      <AuthLayout>
        <h1 className="text-[24px] font-bold leading-8">Pending verification</h1>
        <p role="status" className="mt-3 rounded-control bg-sand-100 px-3 py-3 text-sand-700">Your account has been created. An administrator must verify it before you can log in.</p>
        <Link to="/login" className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-control bg-sage-600 font-medium text-white hover:bg-sage-700">Back to login</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <h1 className="text-[24px] font-bold leading-8">Create your account</h1>
      <p className="mt-1 text-ink-500">Swish is for verified students and faculty only.</p>
      <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
        {formError && <p role="alert" className="rounded-control bg-danger-100 px-3 py-2 text-[14px] text-danger">{formError}</p>}
        <Input label="Full name" autoComplete="name" icon={User} value={form.name} onChange={set('name')} error={errors.name} />
        <Input label="Campus email" type="email" autoComplete="email" icon={Mail} placeholder="you@campus.edu" value={form.email} onChange={set('email')} error={errors.email} />
        <Input label="Password" type={show ? 'text' : 'password'} autoComplete="new-password" icon={Lock} value={form.password} onChange={set('password')} error={errors.password}
          right={<button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="flex h-11 w-11 items-center justify-center rounded-control text-ink-500 hover:bg-canvas">{show ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}</button>} />
        <div>
          <Input label="Recovery email" type="email" autoComplete="off" placeholder="your.name@gmail.com" value={form.recoveryEmail} onChange={set('recoveryEmail')} error={errors.recoveryEmail} />
          <p className="mt-1 text-[13px] text-ink-500">A personal email you can open. Used only to reset your password. We will send a verification link to it.</p>
        </div>
        <Select label="I am a" value={form.role} onChange={set('role')} error={errors.role}>
          <option value="student">Student</option>
          <option value="faculty">Faculty</option>
        </Select>
        <Input label="Department" value={form.department} onChange={set('department')} error={errors.department} placeholder="e.g. Computer Science" />
        {form.role === 'student' && (
          <Select label="Year" value={form.year} onChange={set('year')} error={errors.year}>
            <option value="">Select year</option>
            {YEAR_OPTIONS.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        )}
        <Button type="submit" loading={loading} className="w-full">Create account</Button>
      </form>
      <p className="mt-5 text-center text-ink-500">Already have an account? <Link to="/login" className="font-medium text-sage-600 underline">Log in</Link></p>
    </AuthLayout>
  );
}
