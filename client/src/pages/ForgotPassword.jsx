import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { authApi, getErrorMessage, getFieldErrors } from '../services/api';
import AuthLayout from '../components/AuthLayout';
import { Button, Input, buttonClass } from '../components/ui';

// Step 1 of password recovery: enter the campus email; the reset link goes to its verified recovery email.
export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setError('Enter your campus email'); return; }
    setError('');
    setLoading(true);
    try {
      await authApi.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(getFieldErrors(err).email || getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <AuthLayout>
        <h1 className="text-[24px] font-bold leading-8">Check your recovery email</h1>
        <p role="status" className="mt-3 rounded-control bg-sage-50 px-3 py-3 text-sage-700">
          If that account has a verified recovery email, we have sent a reset link to it. The link works once and expires in 15 minutes.
        </p>
        <p className="mt-3 text-[14px] text-ink-500">Nothing arrived? Check spam. If you never verified your recovery email, ask a Swish administrator for help.</p>
        <Link to="/login" className={buttonClass('primary', 'mt-5 w-full')}>Back to login</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <h1 className="text-[24px] font-bold leading-8">Forgot your password?</h1>
      <p className="mt-1 text-ink-500">Enter your campus email. We will send a reset link to the recovery email on your account.</p>
      <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
        <Input label="Campus email" type="email" autoComplete="email" icon={Mail} placeholder="you@campus.edu" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
        <Button type="submit" loading={loading} className="w-full">Send reset link</Button>
      </form>
      <p className="mt-5 text-center text-ink-500"><Link to="/login" className="font-medium text-sage-600 underline">Back to login</Link></p>
    </AuthLayout>
  );
}
