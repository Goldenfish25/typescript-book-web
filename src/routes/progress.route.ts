// src/routes/progress.route.ts
import { Router } from 'express';
import { toggleChapterProgress, getBookProgress } from '../controllers/progress.controller.js';
import { protect } from '../middlewares/auth.middleware.js';

const router = Router();

// Route lấy tiến độ của một cuốn sách theo ISBN
router.get('/:isbn', protect, getBookProgress);

// Route bật/tắt trạng thái đã đọc của một chương
router.post('/toggle/:isbn/:chapterId', protect, toggleChapterProgress);

export default router;