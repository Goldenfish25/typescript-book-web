// src/middlewares/error.middleware.ts
import type { Request, Response, NextFunction } from 'express';

export const globalErrorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    console.error("🔥 Lỗi hệ thống:", err.stack);
    res.status(500).json({
        message: "Đã có lỗi xảy ra từ phía máy chủ!",
        error: process.env.NODE_ENV === 'development' ? err.message : {}
    });
};