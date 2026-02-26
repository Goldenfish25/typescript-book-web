import type { Request, Response } from 'express';
import { User } from '../models/user.model.js';
import Book from '../models/book.model.js';
import Review from '../models/review.model.js';

/**
 * Lấy dữ liệu tổng hợp cho Dashboard
 */
export const getAdminStats = async (req: Request, res: Response) => {
    try {
        const [userStats, bookStats, reviewStats, categoryDistribution] = await Promise.all([
            // Thống kê User (Loại bỏ tài khoản bị Ban khỏi số lượng Online)
            User.aggregate([
                { $facet: {
                    total: [{ $count: "count" }],
                    online: [{ $match: { isOnline: true, isBanned: false } }, { $count: "count" }],
                    banned: [{ $match: { isBanned: true } }, { $count: "count" }]
                }}
            ]),
            // Thống kê Sách và Lượt xem
            Book.aggregate([
                { $group: { _id: null, total: { $sum: 1 }, views: { $sum: "$views" } }}
            ]),
            // Thống kê Review chờ duyệt
            Review.aggregate([
                { $match: { status: 'pending' } },
                { $count: "count" }
            ]),
            // Phân bổ thể loại (Dùng cho biểu đồ thanh)
            Book.aggregate([
                { $group: { _id: "$category", count: { $sum: 1 } } },
                { $sort: { count: -1 } }
            ])
        ]);

        res.json({
            users: {
                total: userStats[0].total[0]?.count || 0,
                online: userStats[0].online[0]?.count || 0,
                banned: userStats[0].banned[0]?.count || 0
            },
            books: {
                total: bookStats[0]?.total || 0,
                views: bookStats[0]?.views || 0
            },
            reviews: {
                pending: reviewStats[0]?.count || 0
            },
            categories: categoryDistribution
        });
    } catch (error) {
        res.status(500).json({ message: "Lỗi nạp Dashboard" });
    }
};