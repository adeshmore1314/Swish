import { Router } from 'express';
import { body, param } from 'express-validator';
import validate from '../middleware/validate.js';
import { protect } from '../middleware/auth.js';
import { createComment, getComments, deleteComment } from '../controllers/commentController.js';

const router = Router();
router.use(protect);

router.post(
  '/',
  [
    body('post').isMongoId().withMessage('Invalid post id'),
    body('text').isString().trim().isLength({ min: 1, max: 500 }).withMessage('Comment must be 1 to 500 characters'),
  ],
  validate,
  createComment
);
router.get('/:postId', param('postId').isMongoId().withMessage('Invalid post id'), validate, getComments);
router.delete('/:id', param('id').isMongoId().withMessage('Invalid comment id'), validate, deleteComment);

export default router;
