import type { Request, Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.middleware.js';
import Notification from '../models/notification.model.js';

export const getMyNotifications = async (req: AuthRequest, res: Response) => {
    const notifications = await Notification.find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .limit(10);
    res.json(notifications);
};

export const markAsRead = async (req: AuthRequest, res: Response) => {
    await Notification.updateMany({ user: req.user.id, isRead: false }, { isRead: true });
    res.json({ message: "Đã đọc tất cả thông báo" });
};