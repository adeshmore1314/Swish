import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { selfJson } from '../utils/userHelpers.js';
import { createToken, hashToken } from '../utils/tokens.js';
import { appUrl, passwordChangedMail, resetPasswordMail, sendMail, verifyRecoveryEmailMail } from '../utils/mailer.js';

const RESET_TTL_MS = 15 * 60 * 1000; // reset link lifetime
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000; // recovery-email verification link lifetime

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const campusDomains = () =>
  (process.env.CAMPUS_EMAIL_DOMAINS || 'campus.edu').split(',').map((d) => d.trim().toLowerCase()).filter(Boolean);
const isCampusEmail = (email) => campusDomains().some((d) => email.endsWith(`@${d}`));

// Stores a fresh verification token and emails the link to the user's recovery address.
async function sendRecoveryVerification(user) {
  const { token, hash } = createToken();
  await User.updateOne(
    { _id: user._id },
    { $set: { recoveryVerifyTokenHash: hash, recoveryVerifyTokenExpires: new Date(Date.now() + VERIFY_TTL_MS) } }
  );
  await sendMail({ to: user.recoveryEmail, ...verifyRecoveryEmailMail(user.name, `${appUrl()}/verify-recovery-email?token=${token}`) });
}

// POST /api/auth/register (FR-01, AC-01)
export async function register(req, res) {
  const { name, email, password, recoveryEmail, role = 'student', department = '', year = '' } = req.body;

  // Campus verification step 1: official campus email domain only.
  if (!isCampusEmail(email)) {
    throw new ApiError(403, `Registration is limited to campus email addresses (${campusDomains().map((d) => `@${d}`).join(', ')})`);
  }
  if (await User.exists({ email })) throw new ApiError(409, 'An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, 12);
  // Campus verification step 2 (optional): keep accounts "pending" until an admin verifies them.
  const autoVerify = process.env.AUTO_VERIFY_CAMPUS_EMAIL === 'true';
  const user = await User.create({
    name,
    email,
    passwordHash,
    recoveryEmail,
    role,
    department,
    year: role === 'student' ? year : '',
    verificationStatus: autoVerify ? 'verified' : 'pending',
  });

  // The account exists either way; tell the client if the verification email could not be sent.
  let recoveryMailSent = true;
  try {
    await sendRecoveryVerification(user);
  } catch (err) {
    recoveryMailSent = false;
    console.error('Recovery verification email failed:', err.message);
  }

  if (!autoVerify) {
    return sendSuccess(res, { user: selfJson(user), token: null, recoveryMailSent }, 'Account created. An administrator must verify your account before you can log in.', 201);
  }
  return sendSuccess(res, { user: selfJson(user), token: signToken(user._id), recoveryMailSent }, 'Account created', 201);
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw new ApiError(401, 'Invalid email or password');

  if (user.verificationStatus === 'suspended') throw new ApiError(403, 'Your account has been suspended');
  if (user.verificationStatus !== 'verified') throw new ApiError(403, 'Your account is pending verification by an administrator');

  return sendSuccess(res, { user: selfJson(user), token: signToken(user._id) }, 'Logged in');
}

// GET /api/auth/me
export async function me(req, res) {
  return sendSuccess(res, { user: selfJson(req.user) });
}

// POST /api/auth/verify-recovery-email { token } - opened from the emailed link (public)
export async function verifyRecoveryEmail(req, res) {
  const user = await User.findOneAndUpdate(
    { recoveryVerifyTokenHash: hashToken(req.body.token), recoveryVerifyTokenExpires: { $gt: new Date() } },
    { $set: { recoveryEmailVerified: true }, $unset: { recoveryVerifyTokenHash: 1, recoveryVerifyTokenExpires: 1 } }
  );
  if (!user) throw new ApiError(400, 'This verification link is invalid or has expired');
  return sendSuccess(res, null, 'Recovery email verified. You can now reset your password by email if you ever forget it.');
}

// POST /api/auth/resend-recovery-verification (logged in)
export async function resendRecoveryVerification(req, res) {
  if (!req.user.recoveryEmail) throw new ApiError(400, 'Add a recovery email first');
  if (req.user.recoveryEmailVerified) throw new ApiError(400, 'Your recovery email is already verified');
  try {
    await sendRecoveryVerification(req.user);
  } catch (err) {
    console.error('Recovery verification email failed:', err.message);
    throw new ApiError(502, 'We could not send the email. Please try again later.');
  }
  return sendSuccess(res, null, 'Verification email sent');
}

// PUT /api/auth/recovery-email { recoveryEmail, password } (logged in, needs current password)
export async function changeRecoveryEmail(req, res) {
  const account = await User.findById(req.user._id).select('+passwordHash');
  if (!(await bcrypt.compare(req.body.password, account.passwordHash))) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  // A new address starts unverified and cancels any pending reset or verification links.
  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: { recoveryEmail: req.body.recoveryEmail, recoveryEmailVerified: false },
      $unset: { recoveryVerifyTokenHash: 1, recoveryVerifyTokenExpires: 1, resetTokenHash: 1, resetTokenExpires: 1 },
    },
    { new: true }
  );

  let sent = true;
  try {
    await sendRecoveryVerification(user);
  } catch (err) {
    sent = false;
    console.error('Recovery verification email failed:', err.message);
  }
  return sendSuccess(
    res,
    { user: selfJson(user), recoveryMailSent: sent },
    sent ? 'Recovery email saved. Check that inbox to verify it.' : 'Recovery email saved, but the verification email could not be sent. Use "Resend verification".'
  );
}

// POST /api/auth/forgot-password { email }
// Always answers the same way so nobody can use this form to discover which emails have accounts.
export async function forgotPassword(req, res) {
  const user = await User.findOne({ email: req.body.email }).select('+resetTokenExpires');

  if (user && user.verificationStatus === 'verified' && user.recoveryEmail && user.recoveryEmailVerified) {
    // Do not send a second link within 60 seconds of the previous one.
    const issuedRecently = user.resetTokenExpires && user.resetTokenExpires.getTime() > Date.now() + RESET_TTL_MS - 60 * 1000;
    if (!issuedRecently) {
      const { token, hash } = createToken();
      await User.updateOne({ _id: user._id }, { $set: { resetTokenHash: hash, resetTokenExpires: new Date(Date.now() + RESET_TTL_MS) } });
      // Not awaited: response time must not reveal whether the account exists.
      sendMail({ to: user.recoveryEmail, ...resetPasswordMail(user.name, `${appUrl()}/reset-password?token=${token}`) })
        .catch((err) => console.error('Reset email failed:', err.message));
    }
  }
  return sendSuccess(res, null, 'If that account has a verified recovery email, a reset link has been sent to it.');
}

// POST /api/auth/reset-password { token, password }
export async function resetPassword(req, res) {
  const passwordHash = await bcrypt.hash(req.body.password, 12);
  // One atomic step: the token is valid, unexpired and consumed in the same operation (single use).
  const user = await User.findOneAndUpdate(
    { resetTokenHash: hashToken(req.body.token), resetTokenExpires: { $gt: new Date() }, verificationStatus: 'verified' },
    { $set: { passwordHash, passwordChangedAt: new Date() }, $unset: { resetTokenHash: 1, resetTokenExpires: 1 } }
  ).select('name recoveryEmail');
  if (!user) throw new ApiError(400, 'This reset link is invalid or has expired. Request a new one.');

  sendMail({ to: user.recoveryEmail, ...passwordChangedMail(user.name) }).catch((err) => console.error('Notice email failed:', err.message));
  return sendSuccess(res, null, 'Password updated. You can now log in with your new password.');
}
