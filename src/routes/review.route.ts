import { Router } from 'express';
import { 
    getReviewsByBook, 
    postReview, 
    getMyReviews, 
    getAllReviews, 
    deleteReview 
} from '../controllers/review.controller.js';
import { protect, authorize } from '../middlewares/auth.middleware.js';

const router = Router();

/**
 * NHÓM ROUTE CHO NGƯỜI DÙNG
 */

// Lấy danh sách đánh giá của chính người dùng đang đăng nhập
router.get('/my-reviews', protect, getMyReviews);

// Lấy danh sách đánh giá của một cuốn sách (Công khai)
router.get('/:isbn', getReviewsByBook);

// Gửi đánh giá mới cho một cuốn sách (Yêu cầu đăng nhập)
router.post('/:isbn', protect, postReview);


/**
 * NHÓM ROUTE CHO QUẢN TRỊ VIÊN (ADMIN ONLY)
 */

// Lấy toàn bộ đánh giá trong hệ thống để kiểm duyệt
router.get('/admin/all', protect, authorize('admin'), getAllReviews);

// Xóa một đánh giá bất kỳ theo ID
router.delete('/admin/:id', protect, authorize('admin'), deleteReview);

export default router;