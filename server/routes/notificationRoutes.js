import { Router } from 'express';
import { param } from 'express-validator';
import validate from '../middleware/validate.js';
import { protect } from '../middleware/auth.js';
import { getNotifications, getUnreadCount, markRead, markAllRead } from '../controllers/notificationController.js';

const router = Router();
router.use(protect);

router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);
router.put('/read-all', markAllRead);
router.put('/:id/read', param('id').isMongoId().withMessage('Invalid notification id'), validate, markRead);

export default router;
