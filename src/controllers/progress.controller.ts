import type { Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.middleware.js';
import Progress from '../models/progress.model.js';
import Book from '../models/book.model.js';

export const toggleChapterProgress = async (req: AuthRequest, res: Response) => {
    try {
        const { isbn, chapterId } = req.params;
        const userId = req.user.id;

        const book = await Book.findOne({ isbn });
        if (!book) return res.status(404).json({ message: "Sách không tồn tại" });

        let progress = await Progress.findOne({ user: userId, book: book._id });
        if (!progress) {
            progress = await Progress.create({ 
                user: userId, 
                book: book._id, 
                readChapters: [],
                lastChapterRead: chapterId // Lưu luôn chương đầu tiên đọc
            });
        }

        const chapterIndex = progress.readChapters.indexOf(chapterId as any);
        if (chapterIndex > -1) {
            progress.readChapters.splice(chapterIndex, 1);
        } else {
            progress.readChapters.push(chapterId as any);
        }

        // CẬP NHẬT MỐC THỜI GIAN VÀ CHƯƠNG CUỐI
        progress.lastChapterRead = chapterId as any;
        progress.lastReadAt = new Date();

        await progress.save();

        const percent = Math.round((progress.readChapters.length / book.chapters.length) * 100);
        res.json({ percent, readChapters: progress.readChapters });
    } catch (error) {
        res.status(500).json({ message: "Lỗi cập nhật tiến độ" });
    }
};

export const getBookProgress = async (req: AuthRequest, res: Response) => {
    try {
        const { isbn } = req.params;
        const book = await Book.findOne({ isbn });
        const progress = await Progress.findOne({ user: req.user.id, book: book?._id });
        
        if (!progress || !book) return res.json({ percent: 0, readChapters: [] });

        const percent = Math.round((progress.readChapters.length / book.chapters.length) * 100);
        res.json({ percent, readChapters: progress.readChapters });
    } catch (error) {
        res.status(500).json({ message: "Lỗi lấy tiến độ" });
    }
};

