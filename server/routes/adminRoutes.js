import { Router } from 'express';
import { body, param } from 'express-validator';
import validate from '../middleware/validate.js';
import { protect, requireRole } from '../middleware/auth.js';
import {
  getStats, listUsers, verifyUser, suspendUser, listPosts, removePost, listReports, reviewReport,
} from '../controllers/adminController.js';

const router = Router();
const idParam = param('id').isMongoId().withMessage('Invalid id');

// Every admin route: valid JWT + admin role, enforced on the server (NFR-03).
router.use(protect, requireRole('admin'));

router.get('/stats', getStats);
router.get('/users', listUsers);
router.put('/users/:id/verify', idParam, validate, verifyUser);
router.put('/users/:id/suspend', idParam, validate, suspendUser);
router.get('/posts', listPosts);
router.delete('/posts/:id', idParam, validate, removePost);
router.get('/reports', listReports);
router.put('/reports/:id', idParam, body('action').isIn(['keep', 'remove']).withMessage("Action must be 'keep' or 'remove'"), validate, reviewReport);

export default router;
