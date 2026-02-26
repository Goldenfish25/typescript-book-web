import { request } from '../app.js';

export async function init() {
    const token = localStorage.getItem('token');
    // Lấy sẵn từ localStorage để hiện ngay lập tức, tránh đợi API
    const localUsername = localStorage.getItem('username');
    const localRole = localStorage.getItem('role');

    if (!token) return window.navigate('login');

    // 1. Hiển thị tạm thời từ localStorage để tránh chữ "undefined"
    const nameEl = document.getElementById('profile-name');
    const roleEl = document.getElementById('profile-role');
    const initialEl = document.getElementById('profile-initial');

    if (nameEl) nameEl.innerText = localUsername || 'Thành viên PolyBook';
    if (roleEl) roleEl.innerText = localRole === 'admin' ? 'Quản trị viên' : 'Sinh viên Đà Nẵng';
    if (initialEl) initialEl.innerText = (localUsername || 'P').charAt(0).toUpperCase();

    try {
        // 2. Gọi API để lấy dữ liệu mới nhất (số lượng đóng góp, v.v.)
        const userData = await request('/users/profile', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (userData && userData.username) {
            // Cập nhật lại thông tin chính xác từ Server
            nameEl.innerText = userData.username;
            roleEl.innerText = userData.role === 'admin' ? 'Quản trị viên' : 'Sinh viên Đà Nẵng';
            
            // Hiển thị số lượng đóng góp (Total Comments)
            const statsContainer = document.querySelector('.profile-header div');
            if (statsContainer && !document.getElementById('profile-stats')) {
                const statsEl = document.createElement('p');
                statsEl.id = 'profile-stats';
                statsEl.style.fontSize = '0.9rem';
                statsEl.style.marginTop = '5px';
                statsEl.innerHTML = `⭐ <strong>${userData.totalComments || 0}</strong> đóng góp cho cộng đồng`;
                statsContainer.appendChild(statsEl);
            }
        }
    } catch (err) {
        console.error("Lỗi khi lấy thông tin Profile chi tiết:", err);
    }

    // Nạp các thành phần còn lại của trang Profile
    await Promise.all([
        fetchMyReviews(token),
        fetchWishlist(token),
        fetchSuggestions(token)
    ]);
}

/**
 * Nạp danh sách gợi ý kèm kiểm tra lỗi an toàn
 */
async function fetchSuggestions(token) {
    // 1. Gửi yêu cầu kèm Token bảo mật
    const books = await request('/books/suggestions', {
        headers: { 'Authorization': `Bearer ${token}` }
    });

    const container = document.getElementById('suggestions-container');
    if (!container) return;

    // 2. KIỂM TRA AN TOÀN: Chỉ chạy .map nếu dữ liệu là mảng
    if (books && Array.isArray(books)) {
        container.innerHTML = books.map(book => `
            <div class="book-card small" onclick="window.navigate('details', { isbn: '${book.isbn}' })">
                <img src="${book.image || 'images/default-book.png'}" alt="${book.title}">
                <div class="book-card-info">
                    <h5>${book.title}</h5>
                    <small>${book.author}</small>
                </div>
            </div>
        `).join('');
    } else {
        // Nếu API lỗi hoặc không có dữ liệu, hiển thị thông báo nhẹ nhàng
        container.innerHTML = '<p class="text-muted">Chưa có gợi ý nào dành riêng cho bạn.</p>';
        console.warn("Dữ liệu gợi ý không phải là mảng hoặc bị lỗi 403.");
    }
}

/**
 * Nạp danh sách Wishlist kèm theo tiến độ đọc
 */
async function fetchWishlist(token) {
    const list = await request('/wishlist', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const container = document.getElementById('wishlist-container');
    if (!container) return;

    if (list && list.length > 0) {
        container.innerHTML = list.map(item => {
            const book = item.book;
            // Ở đây Luan có thể gọi thêm API progress để lấy % thực tế
            return `
                <div class="book-card small" onclick="window.navigate('details', { isbn: '${book.isbn}' })">
                    <img src="${book.image || 'images/default-book.png'}">
                    <div class="book-card-info">
                        <h5>${book.title}</h5>
                        <p>${book.author}</p>
                    </div>
                </div>
            `;
        }).join('');
    } else {
        container.innerHTML = "<p>Tủ sách của bạn còn trống.</p>";
    }
}

/**
 * Nạp đánh giá cá nhân
 */
async function fetchMyReviews(token) {
    const reviews = await request('/reviews/my-reviews', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    const container = document.getElementById('my-reviews-list');
    if (!container) return;

    if (reviews && reviews.length > 0) {
        container.innerHTML = reviews.map(r => `
            <div class="my-review-card" style="background:white; padding:15px; border-radius:10px; margin-bottom:10px; border-left:5px solid var(--primary);">
                <div style="display:flex; justify-content:space-between;">
                    <strong>Sách: ${r.book?.title}</strong>
                    <span>${'⭐'.repeat(r.rating)}</span>
                </div>
                <p style="margin: 10px 0;">"${r.content}"</p>
                <small class="text-muted">${new Date(r.createdAt).toLocaleDateString('vi-VN')}</small>
            </div>
        `).join('');
    } else {
        container.innerHTML = "<p class='text-muted'>Bạn chưa để lại đánh giá nào.</p>";
    }
}

// Chỉnh sửa hồ sơ
window.toggleEditMode = () => {
    alert("Tính năng chỉnh sửa hồ sơ đang được bảo trì tại PolyBook Đà Nẵng!");
};