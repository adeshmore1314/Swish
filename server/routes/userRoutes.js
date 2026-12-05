import { Router } from 'express';
import { body, param } from 'express-validator';
import validate from '../middleware/validate.js';
import { protect } from '../middleware/auth.js';
import { uploadImageField } from '../middleware/upload.js';
import { getUser, updateProfile, getUserPosts, follow, unfollow, getFollowers, getFollowing } from '../controllers/userController.js';

const router = Router();
const idParam = param('id').isMongoId().withMessage('Invalid user id');

router.use(protect);

router.put(
  '/profile',
  uploadImageField('profilePhoto'),
  [
    body('name').optional().isString().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2 to 80 characters'),
    body('bio').optional().isString().trim().isLength({ max: 300 }).withMessage('Bio must be 300 characters or fewer'),
    body('department').optional().isString().trim().isLength({ max: 80 }).withMessage('Department is too long'),
    body('year').optional().isString().trim().isLength({ max: 20 }).withMessage('Year is too long'),
  ],
  validate,
  updateProfile
);

router.get('/:id', idParam, validate, getUser);
router.get('/:id/posts', idParam, validate, getUserPosts);
router.get('/:id/followers', idParam, validate, getFollowers);
router.get('/:id/following', idParam, validate, getFollowing);
router.post('/:id/follow', idParam, validate, follow);
router.delete('/:id/follow', idParam, validate, unfollow);

export default router;
