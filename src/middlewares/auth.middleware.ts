import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/user.model.js';

export interface AuthRequest extends Request {
    user?: any;
}

/**
 * Middleware bảo vệ các route yêu cầu đăng nhập
 */
export const protect = async (req: AuthRequest, res: Response, next: NextFunction) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded: any = jwt.verify(token, process.env.JWT_SECRET || 'secret');

            // Truy vấn database để lấy thông tin user mới nhất
            const user = await User.findById(decoded.id).select('-password');
            
            if (!user) return res.status(401).json({ message: 'Người dùng không tồn tại' });

            // KIỂM TRA TRẠNG THÁI BAN: Nếu bị khóa, chặn ngay lập tức
            if (user.isBanned) {
                return res.status(403).json({ 
                    message: `Tài khoản của bạn đã bị khóa. Lý do: ${user.banReason || 'Không xác định'}.` 
                });
            }

            req.user = user;
            return next();
        } catch (error) {
            return res.status(401).json({ message: 'Token không hợp lệ hoặc đã hết hạn' });
        }
    }

    if (!token) return res.status(401).json({ message: 'Bạn cần đăng nhập để thực hiện tác vụ này' });
};

/**
 * Middleware phân quyền (Admin/User)
 */
export const authorize = (...roles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: "Bạn không có quyền thực hiện hành động này!" });
        }
        next();
    };
};