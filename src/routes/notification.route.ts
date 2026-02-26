// src/routes/notification.route.ts
import { Router } from 'express';
import { getMyNotifications, markAsRead } from '../controllers/notification.controller.js'; // Đảm bảo đã có controller này
import { protect } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/', protect, getMyNotifications);
router.post('/read', protect, markAsRead);

export default router;