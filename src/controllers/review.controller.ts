import type { Request, Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.middleware.js';
import { checkSensitiveContent } from '../utils/moderator.js';
import Review from '../models/review.model.js';
import Book from '../models/book.model.js';
import { User } from '../models/user.model.js';

export const getReviewsByBook = async (req: Request, res: Response) => {
    try {
        const { isbn } = req.params;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 3;
        const skip = (page - 1) * limit;

        const book = await Book.findOne({ isbn });
        if (!book) return res.status(404).json({ message: "Sách không tồn tại" });

        // CHỈ LẤY REVIEW ĐÃ DUYỆT ĐỂ TRÁNH MISINFORMATION
        const filter = { book: book._id, status: 'approved' };

        const totalReviews = await Review.countDocuments(filter);
        const reviews = await Review.find(filter)
            .populate('user', 'username')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.json({
            reviews,
            currentPage: page,
            totalPages: Math.ceil(totalReviews / limit),
            totalReviews
        });
    } catch (error) {
        res.status(500).json({ message: "Lỗi tải đánh giá" });
    }
};

export const postReview = async (req: AuthRequest, res: Response) => {
    try {
        // 1. Lấy ISBN từ URL params
        const { isbn } = req.params; 
        const { rating, content } = req.body;
        const userId = req.user.id;

        // 2. Tìm ID của sách dựa trên ISBN
        const book = await Book.findOne({ isbn });
        if (!book) return res.status(404).json({ message: "Sách không tồn tại" });

        const { isClean } = checkSensitiveContent(content);
        
        const newReview = new Review({
            user: userId,
            book: book._id, // Gán ID thực tế của sách vào đây
            rating,
            content,
            status: isClean ? 'approved' : 'hidden',
            reportCount: isClean ? 0 : 1 
        });

        await newReview.save();

        // 3. Cập nhật thống kê đóng góp cho Luan
        await User.findByIdAndUpdate(userId, { $inc: { totalComments: 1 } });

        res.status(201).json({ 
            message: isClean ? "Đăng thành công!" : "Đang được xem xét do nội dung nhạy cảm.", 
            review: newReview 
        });
    } catch (error) {
        res.status(500).json({ message: "Lỗi hệ thống khi gửi đánh giá" });
    }
};

/**
 * Lấy danh sách đánh giá của CÁ NHÂN người dùng
 */
export const getMyReviews = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const reviews = await Review.find({ user: userId })
            .populate('book', 'title isbn')
            .sort({ createdAt: -1 });

        res.json(reviews);
    } catch (error) {
        res.status(500).json({ message: "Lỗi lấy danh sách đánh giá cá nhân" });
    }
};

/**
 * Lấy TẤT CẢ đánh giá (Dành cho Admin kiểm duyệt)
 */
export const getAllReviews = async (req: Request, res: Response) => {
    try {
        const reviews = await Review.find()
            .populate('user', 'username')
            .populate('book', 'title')
            .sort({ createdAt: -1 });
        res.json(reviews);
    } catch (error) {
        res.status(500).json({ message: "Lỗi lấy đánh giá" });
    }
};

/**
 * Xóa một đánh giá bất kỳ (Admin only)
 */
export const deleteReview = async (req: Request, res: Response) => {
    try {
        await Review.findByIdAndDelete(req.params.id);
        res.json({ message: "Đã xóa đánh giá" });
    } catch (error) {
        res.status(500).json({ message: "Lỗi xóa đánh giá" });
    }
};