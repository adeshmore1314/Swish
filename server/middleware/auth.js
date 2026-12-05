import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError } from '../utils/apiResponse.js';

// Verifies the JWT and loads the user. Only verified users reach protected features (FR-01, NFR-03).
export async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Authentication required');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Your session has expired. Please log in again.');
  }

  const user = await User.findById(payload.id).select('-passwordHash');
  if (!user) throw new ApiError(401, 'Account no longer exists');

  // A password reset signs out every session that was opened before it.
  if (user.passwordChangedAt && payload.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
    throw new ApiError(401, 'Your password was changed. Please log in again.');
  }

  if (user.verificationStatus === 'suspended') throw new ApiError(403, 'Your account has been suspended');
  if (user.verificationStatus !== 'verified') throw new ApiError(403, 'Your account is pending verification');

  req.user = user;
  next();
}

// Role-based access control: requireRole('admin')
export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : next(new ApiError(403, 'You do not have permission to do this'));
