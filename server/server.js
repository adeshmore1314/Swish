import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import connectDB from './config/db.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import postRoutes from './routes/postRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import exploreRoutes from './routes/exploreRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { smtpConfigured } from './utils/mailer.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error('JWT_SECRET is missing or too short. Set a long random value in server/.env');
  process.exit(1);
}

const app = express();
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim()) }));
app.use(express.json({ limit: '100kb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Rate limit login/register (NFR-03)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'production' ? 30 : 200,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, data: null, message: 'Too many attempts. Please try again in a few minutes.' },
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Stricter limit for password-recovery and email-sending routes
const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'production' ? 10 : 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, data: null, message: 'Too many requests. Please try again in a few minutes.' },
});
app.use(
  ['/api/auth/forgot-password', '/api/auth/reset-password', '/api/auth/verify-recovery-email', '/api/auth/resend-recovery-verification', '/api/auth/recovery-email'],
  recoveryLimiter
);

app.get('/api/health', (req, res) => res.json({ success: true, data: { status: 'ok' }, message: 'Swish API running' }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/explore', exploreRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => app.listen(PORT, () => {
    console.log(`Swish API listening on port ${PORT}`);
    console.log(smtpConfigured()
      ? `Email: SMTP configured (${process.env.SMTP_HOST})`
      : 'Email: SMTP NOT configured. Verification/reset links are printed here instead of emailed. Add SMTP_HOST, SMTP_USER and SMTP_PASS to server/.env, then restart.');
  }))
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
