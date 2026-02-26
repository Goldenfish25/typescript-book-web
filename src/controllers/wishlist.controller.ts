import type { Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.middleware.js';
import Wishlist from '../models/wishlist.model.js';
import Book from '../models/book.model.js';

/**
 * Thêm hoặc Xóa khỏi danh sách yêu thích (Toggle)
 */
export const toggleWishlist = async (req: AuthRequest, res: Response) => {
    try {
        const { isbn } = req.params;
        const userId = req.user.id;

        const book = await Book.findOne({ isbn });
        if (!book) return res.status(404).json({ message: "Sách không tồn tại" });

        const existing = await Wishlist.findOne({ user: userId, book: book._id });

        if (existing) {
            await Wishlist.findByIdAndDelete(existing._id);
            return res.json({ added: false, message: "Đã xóa khỏi danh sách yêu thích" });
        } else {
            await Wishlist.create({ user: userId, book: book._id });
            return res.json({ added: true, message: "Đã thêm vào danh sách yêu thích" });
        }
    } catch (error) {
        res.status(500).json({ message: "Lỗi xử lý danh sách yêu thích" });
    }
};

/**
 * Lấy danh sách yêu thích của người dùng hiện tại
 */
export const getMyWishlist = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const list = await Wishlist.find({ user: userId })
            .populate('book', 'title author isbn image')
            .sort({ createdAt: -1 });
        res.json(list);
    } catch (error) {
        res.status(500).json({ message: "Lỗi tải danh sách yêu thích" });
    }
};