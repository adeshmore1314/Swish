import { useState } from 'react';
import { authApi, getErrorMessage, getFieldErrors } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Input } from './ui';

// Lets the user add, change and verify the recovery email used for password reset.
// Changing it needs the current password, so a stolen session cannot redirect resets.
export default function RecoveryEmailCard() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ recoveryEmail: '', password: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [resending, setResending] = useState(false);

  const hasEmail = Boolean(user.recoveryEmailMasked);

  async function onSubmit(e) {
    e.preventDefault();
    const next = {};
    if (!/^\S+@\S+\.\S+$/.test(form.recoveryEmail.trim())) next.recoveryEmail = 'Enter a valid recovery email';
    if (!form.password) next.password = 'Enter your current password';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const data = await authApi.changeRecoveryEmail(form.recoveryEmail.trim(), form.password);
      updateUser(data.user);
      setForm({ recoveryEmail: '', password: '' });
      toast.success(data.recoveryMailSent ? 'Saved. Check that inbox to verify it.' : 'Saved, but the verification email could not be sent. Use Resend verification.');
    } catch (err) {
      const fields = getFieldErrors(err);
      if (Object.keys(fields).length) setErrors(fields);
      else if (/password/i.test(getErrorMessage(err))) setErrors({ password: getErrorMessage(err) });
      else toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function resend() {
    setResending(true);
    try {
      await authApi.resendRecoveryVerification();
      toast.success('Verification email sent');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  }

  return (
    <section aria-labelledby="recovery-title" className="mt-6 space-y-4 rounded-card border border-line bg-surface p-4 shadow-card md:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="recovery-title" className="text-[18px] font-medium">Password recovery email</h2>
        {hasEmail
          ? <Badge tone={user.recoveryEmailVerified ? 'verified' : 'pending'}>{user.recoveryEmailVerified ? 'Verified' : 'Not verified'}</Badge>
          : <Badge tone="danger">Not set</Badge>}
      </div>
      <p className="text-ink-500">
        {hasEmail
          ? <>Reset links are sent to <span className="font-medium text-ink-900">{user.recoveryEmailMasked}</span>{user.recoveryEmailVerified ? '.' : ', but only after you verify it.'}</>
          : 'Add a personal email you can open. Without a verified recovery email you cannot reset a forgotten password.'}
      </p>
      {hasEmail && !user.recoveryEmailVerified && <Button variant="secondary" loading={resending} onClick={resend}>Resend verification</Button>}

      <form onSubmit={onSubmit} noValidate className="space-y-4 border-t border-line pt-4">
        <Input label={hasEmail ? 'New recovery email' : 'Recovery email'} type="email" autoComplete="off" value={form.recoveryEmail} onChange={(e) => setForm((f) => ({ ...f, recoveryEmail: e.target.value }))} error={errors.recoveryEmail} />
        <Input label="Current password" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} error={errors.password} />
        <div className="flex justify-end"><Button type="submit" loading={saving}>{hasEmail ? 'Change recovery email' : 'Save recovery email'}</Button></div>
      </form>
    </section>
  );
}
