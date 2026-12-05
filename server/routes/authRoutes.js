import { Router } from 'express';
import { body } from 'express-validator';
import validate from '../middleware/validate.js';
import { protect } from '../middleware/auth.js';
import {
  register, login, me, forgotPassword, resetPassword,
  verifyRecoveryEmail, resendRecoveryVerification, changeRecoveryEmail,
} from '../controllers/authController.js';

const router = Router();

const email = body('email').isString().trim().toLowerCase().isEmail().withMessage('Enter a valid email address');

const passwordRule = (field = 'password') =>
  body(field)
    .isString().isLength({ min: 8, max: 72 }).withMessage('Password must be 8 to 72 characters')
    .matches(/[A-Za-z]/).withMessage('Password must include a letter')
    .matches(/\d/).withMessage('Password must include a number');

// Recovery email: valid, and different from the campus login email.
const recoveryEmail = body('recoveryEmail')
  .isString().trim().toLowerCase().isEmail().withMessage('Enter a valid recovery email')
  .custom((value, { req }) => value !== String(req.body.email || req.user?.email || '').toLowerCase())
  .withMessage('Recovery email must be different from your campus email');

const tokenRule = body('token').isString().isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('This link is invalid');

router.post(
  '/register',
  [
    body('name').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2 to 80 characters'),
    email,
    recoveryEmail,
    passwordRule(),
    body('role').optional().isIn(['student', 'faculty']).withMessage('Role must be student or faculty'),
    body('department').optional().isString().trim().isLength({ max: 80 }).withMessage('Department is too long'),
    body('year').optional().isString().trim().isLength({ max: 20 }).withMessage('Year is too long'),
  ],
  validate,
  register
);

router.post('/login', [email, body('password').isString().notEmpty().withMessage('Password is required')], validate, login);
router.get('/me', protect, me);

// Password recovery through a verified recovery email
router.post('/forgot-password', [email], validate, forgotPassword);
router.post('/reset-password', [tokenRule, passwordRule()], validate, resetPassword);
router.post('/verify-recovery-email', [tokenRule], validate, verifyRecoveryEmail);
router.post('/resend-recovery-verification', protect, resendRecoveryVerification);
router.put(
  '/recovery-email',
  protect,
  [recoveryEmail, body('password').isString().notEmpty().withMessage('Enter your current password')],
  validate,
  changeRecoveryEmail
);

export default router;
