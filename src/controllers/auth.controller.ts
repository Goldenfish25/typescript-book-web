import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/user.model.js'; // Sử dụng named export
import type { AuthRequest } from '../middlewares/auth.middleware.js';

export const register = async (req: Request, res: Response) => {
    try {
        const { username, password } = req.body;
        const userExists = await User.findOne({ username });
        if (userExists) return res.status(400).json({ message: "Tên đăng nhập đã tồn tại" });

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = await User.create({ 
            username, 
            password: hashedPassword, 
            role: 'user' 
        });
        res.status(201).json({ message: "Đăng ký thành công", userId: newUser._id });
    } catch (error) {
        res.status(500).json({ message: "Lỗi Server" });
    }
};

export const login = async (req: Request, res: Response) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username });

        if (user && (await bcrypt.compare(password, user.password))) {
            // CẬP NHẬT TRẠNG THÁI TRỰC TUYẾN
            user.isOnline = true;
            user.lastLogin = new Date();
            await user.save();

            const token = jwt.sign(
                { id: user._id, role: user.role }, 
                process.env.JWT_SECRET || 'secret', 
                { expiresIn: '1d' }
            );
            
            res.json({ 
                token, 
                username: user.username, 
                role: user.role 
            });
        } else {
            res.status(401).json({ message: "Tên đăng nhập hoặc mật khẩu sai" });
        }
    } catch (error) {
        res.status(500).json({ message: "Lỗi Server" });
    }
};

/**
 * ĐĂNG XUẤT: Cập nhật trạng thái Offline
 */
export const logout = async (req: AuthRequest, res: Response) => {
    try {
        const user = await User.findById(req.user.id);
        if (user) {
            user.isOnline = false;
            await user.save();
        }
        res.json({ message: "Đã đăng xuất an toàn" });
    } catch (error) {
        res.status(500).json({ message: "Lỗi khi đăng xuất" });
    }
};