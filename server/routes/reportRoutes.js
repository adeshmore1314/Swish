import { Router } from 'express';
import { body } from 'express-validator';
import validate from '../middleware/validate.js';
import { protect } from '../middleware/auth.js';
import { createReport } from '../controllers/reportController.js';

const router = Router();

router.post(
  '/',
  protect,
  [
    body('post').isMongoId().withMessage('Invalid post id'),
    body('reason').isString().trim().isLength({ min: 3, max: 300 }).withMessage('Reason must be 3 to 300 characters'),
  ],
  validate,
  createReport
);

export default router;
