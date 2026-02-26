import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/user.model.js';
import Notification from '../models/notification.model.js';
import type { AuthRequest } from '../middlewares/auth.middleware.js';

/**
 * Lấy danh sách toàn bộ người dùng (Admin)
 */
export const getUsers = async (req: Request, res: Response) => {
    try {
        const users = await User.find().select('-password').sort({ createdAt: -1 });
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: "Lỗi lấy danh sách thành viên PolyBook" });
    }
};

/**
 * NGƯỜI DÙNG TỰ CẬP NHẬT HỒ SƠ (Hàm bị thiếu của Luan)
 */
export const updateProfile = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user.id;
        const { username, password } = req.body;

        const updateData: any = {};
        if (username) updateData.username = username;
        if (password) {
            const salt = await bcrypt.genSalt(10);
            updateData.password = await bcrypt.hash(password, salt);
        }

        const updatedUser = await User.findByIdAndUpdate(userId, updateData, { new: true }).select('-password');
        
        res.json({ 
            message: "Cập nhật thông tin thành công!", 
            user: { username: updatedUser?.username, role: updatedUser?.role } 
        });
    } catch (error) {
        res.status(500).json({ message: "Lỗi khi cập nhật hồ sơ cá nhân" });
    }
};

/**
 * KHÓA/MỞ KHÓA TÀI KHOẢN (Admin)
 */
export const toggleBanUser = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { reason } = req.body; // Lấy lý do từ body
        const user = await User.findById(id);
        
        if (!user) return res.status(404).json({ message: "Không tìm thấy người dùng" });
        if (user.role === 'admin') return res.status(400).json({ message: "Không thể khóa Admin!" });

        user.isBanned = !user.isBanned;
        
        // Nếu khóa thì lưu lý do, nếu mở thì xóa lý do
        if (user.isBanned) {
            user.banReason = reason || "Vi phạm tiêu chuẩn cộng đồng PolyBook.";
        } else {
            user.banReason = "";
        }

        await user.save();

        // TẠO THÔNG BÁO CHO USER
        await Notification.create({
            user: user._id,
            type: user.isBanned ? 'warning' : 'success',
            message: user.isBanned 
                ? `Tài khoản của bạn đã bị khóa. Lý do: ${reason}` 
                : "Chào mừng bạn trở lại! Tài khoản của bạn đã được mở khóa."
        });

        res.json({ 
            message: user.isBanned ? "Đã khóa tài khoản thành công" : "Đã mở khóa tài khoản",
            isBanned: user.isBanned 
        });
    } catch (error) {
        res.status(500).json({ message: "Lỗi xử lý lệnh Ban" });
    }
};
/**
 * THAY ĐỔI QUYỀN HẠN (Admin)
 */
export const updateUserRole = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { role } = req.body;
        await User.findByIdAndUpdate(id, { role });
        res.json({ message: "Đã cập nhật quyền hạn thành công" });
    } catch (error) {
        res.status(500).json({ message: "Lỗi cập nhật Role" });
    }
};

/**
 * XÓA NGƯỜI DÙNG (Admin)
 */
export const deleteUser = async (req: Request, res: Response) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        res.json({ message: "Đã xóa người dùng khỏi hệ thống" });
    } catch (error) {
        res.status(500).json({ message: "Lỗi khi xóa người dùng" });
    }
};

/**
 * Lấy thông tin cá nhân kèm thống kê (MỚI)
 */
export const getProfile = async (req: AuthRequest, res: Response) => {
    try {
        // Tìm user theo ID từ Token và loại bỏ password
        const user = await User.findById(req.user.id).select('-password');
        
        if (!user) {
            return res.status(404).json({ message: "Không tìm thấy người dùng" });
        }
        
        res.json(user); // Trả về object chứa username, role, totalComments...
    } catch (error) {
        res.status(500).json({ message: "Lỗi nạp hồ sơ" });
    }
};