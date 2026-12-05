import { Router } from 'express';
import { body, param } from 'express-validator';
import validate from '../middleware/validate.js';
import { protect } from '../middleware/auth.js';
import { uploadImageField } from '../middleware/upload.js';
import { createPost, getFeed, getPost, updatePost, deletePost, toggleLike } from '../controllers/postController.js';

const router = Router();
const idParam = param('id').isMongoId().withMessage('Invalid post id');
const caption = body('caption').optional().isString().trim().isLength({ max: 500 }).withMessage('Caption must be 500 characters or fewer');

router.use(protect);

router.post('/', uploadImageField('image'), [caption], validate, createPost);
router.get('/', getFeed);
router.get('/:id', idParam, validate, getPost);
router.put('/:id', idParam, body('caption').isString().trim().isLength({ max: 500 }).withMessage('Caption must be 500 characters or fewer'), validate, updatePost);
router.delete('/:id', idParam, validate, deletePost);
router.post('/:id/like', idParam, validate, toggleLike);

export default router;
