// src/server.ts
import app from './app.js';

/**
 * Lấy cổng từ biến môi trường hoặc mặc định là 5000
 */
const PORT = process.env.PORT || 5000;

/**
 * Khởi chạy máy chủ Node.js
 */
const server = app.listen(PORT, () => {
    console.log(`
    🚀  PolyBook Server đã sẵn sàng!
    📡  Địa chỉ: http://localhost:${PORT}
    🏠  Vị trí: Da Nang, Vietnam
    ---------------------------------------------------
    `);
});

// Xử lý các lỗi hệ thống không mong muốn
process.on('unhandledRejection', (err: Error) => {
    console.log('❌ Lỗi nghiêm trọng:', err.message);
    server.close(() => process.exit(1));
});