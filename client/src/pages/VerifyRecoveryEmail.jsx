import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi, getErrorMessage } from '../services/api';
import AuthLayout from '../components/AuthLayout';
import { Spinner, buttonClass } from '../components/ui';

// Opened from the verification email (/verify-recovery-email?token=...).
export default function VerifyRecoveryEmail() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [state, setState] = useState(token ? 'loading' : 'error');
  const [message, setMessage] = useState(token ? '' : 'This link is missing its token.');
  const started = useRef(false); // the token works once, so never call twice (React StrictMode runs effects twice in dev)

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    authApi.verifyRecoveryEmail(token)
      .then(() => setState('success'))
      .catch((err) => { setState('error'); setMessage(getErrorMessage(err)); });
  }, [token]);

  return (
    <AuthLayout>
      <h1 className="text-[24px] font-bold leading-8">Recovery email</h1>
      {state === 'loading' && <div className="mt-5 flex justify-center"><Spinner size={32} /></div>}
      {state === 'success' && <p role="status" className="mt-3 rounded-control bg-sage-50 px-3 py-3 text-sage-700">Your recovery email is verified. You can now reset your password by email if you forget it.</p>}
      {state === 'error' && <p role="alert" className="mt-3 rounded-control bg-danger-100 px-3 py-3 text-danger">{message} Log in and use "Resend verification" in Edit profile to get a new link.</p>}
      {state !== 'loading' && <Link to="/" className={buttonClass('primary', 'mt-5 w-full')}>Continue to Swish</Link>}
    </AuthLayout>
  );
}
