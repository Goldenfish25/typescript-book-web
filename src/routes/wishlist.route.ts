import { Router } from 'express';
import { toggleWishlist, getMyWishlist } from '../controllers/wishlist.controller.js';
import { protect } from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/toggle/:isbn', protect, toggleWishlist);
router.get('/', protect, getMyWishlist);

export default router;