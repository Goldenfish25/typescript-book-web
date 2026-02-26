import type { Request, Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.middleware.js';
import Book from '../models/book.model.js';
import Progress from '../models/progress.model.js';
import Review from '../models/review.model.js';
import Wishlist from '../models/wishlist.model.js';

/**
 * Lấy danh sách sách kèm Tìm kiếm & Lọc nâng cao
 */
export const getBooks = async (req: Request, res: Response) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 6;
        const skip = (page - 1) * limit;

        const { q, category, author } = req.query;

        // Xây dựng bộ lọc động
        const query: any = {};

        // Tìm kiếm theo từ khóa (Tiêu đề hoặc Tác giả)
        if (q) {
            query.$or = [
                { title: { $regex: q, $options: 'i' } },
                { author: { $regex: q, $options: 'i' } },
                { isbn: { $regex: q, $options: 'i' } }
            ];
        }

        // Lọc theo thể loại chính xác
        if (category && category !== 'all') {
            query.category = category;
        }

        // Lọc theo tác giả
        if (author) {
            query.author = { $regex: author, $options: 'i' };
        }

        const totalBooks = await Book.countDocuments(query);
        const books = await Book.find(query)
            .sort({ createdAt: -1 }) // Sách mới nhất lên đầu
            .skip(skip)
            .limit(limit)
            .select('-chapters');

        res.json({
            books,
            currentPage: page,
            totalPages: Math.ceil(totalBooks / limit),
            totalBooks
        });
    } catch (error) {
        res.status(500).json({ message: "Lỗi khi lấy danh sách sách" });
    }
};

/**
 * Lấy danh sách tất cả Thể loại hiện có (Dùng cho Dropdown lọc)
 */
export const getCategories = async (req: Request, res: Response) => {
    try {
        const categories = await Book.distinct('category');
        res.json(categories);
    } catch (error) {
        res.status(500).json({ message: "Lỗi nạp thể loại" });
    }
};

/**
 * Lấy chi tiết sách và TỰ ĐỘNG TĂNG LƯỢT XEM
 */
export const getBookDetails = async (req: Request, res: Response) => {
    try {
        const { isbn } = req.params;

        // TĂNG LƯỢT XEM: Dùng $inc để tăng views thêm 1 đơn vị mỗi khi gọi API
        const book = await Book.findOneAndUpdate(
            { isbn },
            { $inc: { views: 1 } },
            { new: true }
        ).lean();

        if (!book) return res.status(404).json({ message: "Sách không tồn tại" });

        // TÍNH TOÁN THỐNG KÊ REVIEW (Chỉ tính những review đã approved để tránh misinformation)
        const stats = await Review.aggregate([
            { $match: { book: book._id, status: 'approved' } }, 
            { $group: { 
                _id: null, 
                avgScore: { $avg: "$rating" }, 
                count: { $sum: 1 } 
            } }
        ]);

        res.json({
            ...book,
            average_score: stats.length > 0 ? stats[0].avgScore.toFixed(1) : 0,
            review_count: stats.length > 0 ? stats[0].count : 0
        });
    } catch (error) {
        res.status(500).json({ message: "Lỗi lấy chi tiết sách" });
    }
};

/**
 * Lấy nội dung chương và CẬP NHẬT VỊ TRÍ ĐANG ĐỌC
 */
export const getChapterContent = async (req: AuthRequest, res: Response) => {
    try {
        const { isbn, chapterId } = req.params;
        const userId = req.user.id;

        const book = await Book.findOne({ isbn });
        if (!book) return res.status(404).json({ message: "Không tìm thấy sách" });

        const chapter = book.chapters.find(c => String((c as any)._id) === chapterId);
        if (!chapter) return res.status(404).json({ message: "Không tìm thấy chương" });

        // CẬP NHẬT TIẾN ĐỘ: Lưu lại chương cuối cùng vừa mở và mốc thời gian
        await Progress.findOneAndUpdate(
            { user: userId, book: book._id },
            { 
                lastChapterRead: chapterId, 
                lastReadAt: new Date() 
            },
            { upsert: true } // Nếu chưa từng đọc cuốn này thì tạo mới bản ghi tiến độ
        );

        res.json({
            title: chapter.title,
            content: chapter.content
        });
    } catch (error) {
        res.status(500).json({ message: "Lỗi hệ thống khi tải chương" });
    }
};

/**
 * Tìm kiếm sách
 */
export const searchBooks = async (req: Request, res: Response) => {
    const { q } = req.query; 
    const books = await Book.find({
        $or: [
            { title: { $regex: q, $options: 'i' } },
            { author: { $regex: q, $options: 'i' } },
            { isbn: { $regex: q, $options: 'i' } }
        ]
    }).limit(10);
    res.json(books);
};

/**
 * XÓA SÁCH (Dành cho Admin)
 */
export const deleteBook = async (req: Request, res: Response) => {
    try {
        const { isbn } = req.params;
        const book = await Book.findOne({ isbn });

        if (!book) return res.status(404).json({ message: "Không tìm thấy sách" });

        // Cascading Delete: Xóa mọi thứ liên quan đến ID cuốn sách này
        await Promise.all([
            Review.deleteMany({ book: book._id }),
            Progress.deleteMany({ book: book._id }),
            Book.findByIdAndDelete(book._id)
        ]);

        res.json({ message: `Đã xóa cuốn sách "${book.title}" và toàn bộ dữ liệu liên quan.` });
    } catch (error) {
        res.status(500).json({ message: "Lỗi khi xóa sách và dữ liệu liên quan" });
    }
};

export const createBook = async (req: Request, res: Response) => {
    try {
        const { isbn, title, author, year, chapters } = req.body;

        // 1. Kiểm tra ISBN đã tồn tại chưa
        const existingBook = await Book.findOne({ isbn });
        if (existingBook) {
            return res.status(400).json({ message: "Mã ISBN này đã tồn tại trong thư viện!" });
        }

        // 2. Tạo sách mới
        const newBook = await Book.create({
            isbn,
            title,
            author,
            year,
            chapters: chapters || [] // Cho phép tạo sách chưa có chương
        });

        res.status(201).json({ message: "Thêm sách thành công!", book: newBook });
    } catch (error: any) {
        res.status(500).json({ message: "Lỗi Server khi thêm sách: " + error.message });
    }
};


/**
 * Gợi ý sách dựa trên sở thích cá nhân
 */
export const getSuggestions = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        
        // 1. Lấy danh sách ID các cuốn sách Luan đã lưu
        const wishlist = await Wishlist.find({ user: userId });
        const savedBookIds = wishlist.map(item => item.book);

        if (savedBookIds.length === 0) {
            // Nếu chưa lưu gì, gợi ý 4 cuốn mới nhất
            const genericBooks = await Book.find().sort({ createdAt: -1 }).limit(4);
            return res.json(genericBooks);
        }

        // 2. Tìm thông tin các cuốn sách đã lưu để lấy tác giả
        const savedBooks = await Book.find({ _id: { $in: savedBookIds } });
        const authors = [...new Set(savedBooks.map(b => b.author))];

        // 3. Tìm sách của cùng tác giả nhưng chưa có trong Wishlist
        const suggestedBooks = await Book.find({
            author: { $in: authors },
            _id: { $nin: savedBookIds }
        }).limit(4);

        res.json(suggestedBooks);
    } catch (error) {
        res.status(500).json({ message: "Lỗi hệ thống khi tạo gợi ý" });
    }
};
