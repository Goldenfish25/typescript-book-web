import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';
import { User } from './models/user.model.js';
import Book from './models/book.model.js';
import Review from './models/review.model.js';
import Wishlist from './models/wishlist.model.js';
import Progress from './models/progress.model.js';

dotenv.config();

const seedData = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/polybook');
        console.log("--- Bắt đầu quy trình Seed dữ liệu PolyBook ---");

        // 1. Dọn dẹp dữ liệu cũ để tránh chồng chéo
        await Promise.all([
            User.deleteMany({}), Book.deleteMany({}), Review.deleteMany({}),
            Wishlist.deleteMany({}), Progress.deleteMany({})
        ]);
        console.log("✔ Đã dọn dẹp Database");

        // 2. Tạo Người dùng mẫu (Admin & User)
        const salt = await bcrypt.genSalt(10);
        const password = await bcrypt.hash('admin123', salt);

        const admin = await User.create({
            username: 'luan_admin', password, role: 'admin',
            isBanned: false, isOnline: true
        });

        const student = await User.create({
            username: 'student_danang', password, role: 'user',
            isBanned: false, preferredGenres: ['Backend', 'TypeScript']
        });
        console.log("✔ Đã tạo tài khoản mẫu");

        // 3. Tạo 20 cuốn sách với cấu trúc Tập/Chương chuẩn
        const booksData = [];
        for (let i = 1; i <= 20; i++) {
            booksData.push({
                isbn: `10000000${i.toString().padStart(2, '0')}`,
                title: `Lập trình Node.js Tập ${i}`,
                author: i % 2 === 0 ? "Luan Tran" : "Doug Lloyd",
                year: 2026,
                category: i % 2 === 0 ? "Backend" : "Frontend",
                status: 'published',
                views: Math.floor(Math.random() * 200),
                chapters: [
                    { vol: 1, chapter_num: 1, title: "Khởi đầu nan", content: "Nội dung chương 1 của tập " + i },
                    { vol: 1, chapter_num: 2, title: "Làm chủ cú pháp", content: "Nội dung chương 2 của tập " + i }
                ]
            });
        }
        const createdBooks = await Book.insertMany(booksData);
        console.log("✔ Đã nạp 20 cuốn sách mẫu");

        // 4. Tạo dữ liệu liên kết (Review & Progress)
        const sampleBook = createdBooks[0];
        // SỬA LỖI: Ép kiểu để lấy _id của chương
        const firstChapterId = (sampleBook.chapters[0] as any)._id;

        await Review.create({
            user: student._id, book: sampleBook._id,
            rating: 5, content: "Sách cực hay, mình đã học được rất nhiều!", status: 'approved'
        });

        await Progress.create({
            user: student._id, book: sampleBook._id,
            readChapters: [firstChapterId],
            lastChapterRead: firstChapterId,
            lastReadAt: new Date()
        });
        console.log("✔ Đã tạo dữ liệu tương tác mẫu");

        console.log("--- SEED DỮ LIỆU HOÀN TẤT ---");
        process.exit();
    } catch (error) {
        console.error("❌ Lỗi Seed dữ liệu:", error);
        process.exit(1);
    }
};

seedData();