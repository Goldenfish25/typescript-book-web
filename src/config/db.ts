import mongoose from 'mongoose';
import * as dotenv from 'dotenv';

// Khởi chạy dotenv để đọc file .env
dotenv.config();

/**
 * Hàm kết nối tới cơ sở dữ liệu MongoDB
 */
const connectDB = async (): Promise<void> => {
    try {
        const mongoUri = process.env.MONGO_URI;

        if (!mongoUri) {
            throw new Error("MONGO_URI không được định nghĩa trong file .env");
        }

        const conn = await mongoose.connect(mongoUri);

        console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    } catch (error: any) {
        console.error(`❌ Error: ${error.message}`);
        // Thoát process với mã lỗi 1 nếu kết nối thất bại
        process.exit(1);
    }
};

export default connectDB;