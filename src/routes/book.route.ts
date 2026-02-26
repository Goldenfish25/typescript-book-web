import { Router } from 'express';
import { 
    getBooks, 
    getCategories, // Thêm hàm này vào import
    getBookDetails, 
    getChapterContent,
    createBook, 
    deleteBook ,
    getSuggestions
} from '../controllers/book.controller.js';
import { protect, authorize } from '../middlewares/auth.middleware.js';

const router = Router();

// 1. Các route có đường dẫn cố định phải đặt TRÊN
router.get('/', getBooks);
router.get('/categories', getCategories); // CHUYỂN LÊN ĐÂY
router.get('/suggestions', protect, getSuggestions);

// 2. Các route có tham số động (/:param) đặt ở DƯỚI
router.get('/:isbn', getBookDetails);
router.get('/:isbn/chapters/:chapterId', protect, getChapterContent);

router.post('/', protect, authorize('admin'), createBook);
router.delete('/:isbn', protect, authorize('admin'), deleteBook);

export default router;