// src/app.ts
import express, { type Application, type Request, type Response } from 'express';
import cors from 'cors';
import * as dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import connectDB from './config/db.js';
import authRoutes from './routes/auth.route.js';
import bookRoutes from './routes/book.route.js';
import reviewRoutes from './routes/review.route.js';
import userRoutes from './routes/user.route.js'; 
import wishlistRoutes from './routes/wishlist.route.js';
import progressRoutes from './routes/progress.route.js'; 
import notificationRoutes from './routes/notification.route.js'; 

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
const app: Application = express();

// 1. Kết nối Database
connectDB();

// 2. Middlewares
app.use(cors());
app.use(express.json());

const publicPath = path.join(__dirname, '../public');
app.use(express.static(publicPath));

// 3. API Routes
app.use('/auth', authRoutes);
app.use('/books', bookRoutes);
app.use('/reviews', reviewRoutes);
app.use('/users', userRoutes); 
app.use('/wishlist', wishlistRoutes);
app.use('/progress', progressRoutes); // THÊM DÒNG NÀY
app.use('/notifications', notificationRoutes); // THÊM DÒNG NÀY

app.get('*', (req: Request, res: Response) => {
    // Nếu là yêu cầu API nhưng sai đường dẫn thì trả về 404 thay vì file HTML
    if (req.path.startsWith('/auth') || req.path.startsWith('/books') || 
        req.path.startsWith('/reviews') || req.path.startsWith('/users')) {
        return res.status(404).json({ message: "API không tồn tại" });
    }
    
    // Các đường dẫn giao diện (như /admin, /profile) sẽ trả về index.html
    res.sendFile(path.join(publicPath, 'index.html'));
});

// XUẤT APP RA ĐỂ server.ts SỬ DỤNG
export default app;