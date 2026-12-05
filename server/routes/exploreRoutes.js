import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { getExplore } from '../controllers/exploreController.js';

const router = Router();
router.get('/', protect, getExplore);
export default router;
