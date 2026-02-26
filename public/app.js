/**
 * POLYBOOK - CORE APP LOGIC
 * Quản lý Routing, Auth State, và Notifications
 */

const routes = {
    'home':     { view: '/views/home.html',     controller: 'BookController.js' },
    'details':  { view: '/views/details.html',  controller: 'BookDetailController.js' },
    'login':    { view: '/views/login.html',    controller: 'AuthController.js' },
    'register': { view: '/views/register.html', controller: 'AuthController.js' },
    'profile':  { view: '/views/profile.html',  controller: 'ProfileController.js' },
    'admin':    { view: '/views/admin.html',    controller: 'AdminController.js' }
};

/**
 * CẬP NHẬT TRẠNG THÁI GIAO DIỆN (HEADER)
 */
export function updateUI() {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    const username = localStorage.getItem('username');
    
    const authLinks = document.getElementById('auth-links');
    const userLinks = document.getElementById('user-links');
    const navUser = document.getElementById('nav-username');
    const adminBtn = document.getElementById('admin-btn');

    if (token && token !== "undefined") {
        authLinks?.classList.add('hidden');
        userLinks?.classList.remove('hidden');
        if (navUser) navUser.innerText = username || 'Thành viên';
        
        // Chỉ hiện nút Quản trị nếu User là Admin
        if (role === 'admin') adminBtn?.classList.remove('hidden');
        else adminBtn?.classList.add('hidden');

        // Nạp thông báo mỗi khi UI cập nhật
        fetchNotifications(token);
    } else {
        authLinks?.classList.remove('hidden');
        userLinks?.classList.add('hidden');
    }
}

/**
 * ĐIỀU HƯỚNG TRANG (SPA ROUTER)
 */
window.navigate = async (page, params = {}, push = true) => {
    const route = routes[page] || routes['home'];
    const mainContent = document.getElementById('main-content');

    try {
        // 1. Tải file HTML view
        const response = await fetch(route.view);
        mainContent.innerHTML = await response.text();

        // 2. Import và khởi chạy Controller tương ứng
        // Thêm timestamp để tránh cache khi Luan sửa code
        const module = await import(`./controllers/${route.controller}?v=${Date.now()}`);
        if (module.init) await module.init(params);

        // 3. Cập nhật URL trình duyệt
        if (push) history.pushState({ page, params }, '', page === 'home' ? '/' : `/${page}`);
        
        updateUI();
        window.scrollTo(0, 0);
    } catch (err) {
        console.error("Lỗi điều hướng PolyBook:", err);
    }
};

/**
 * ĐĂNG XUẤT: Đồng bộ Offline với Backend
 */
window.logout = async () => {
    const token = localStorage.getItem('token');
    if (token) {
        // Báo cho Backend set isOnline = false trước khi xóa token
        await request('/auth/logout', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
    }
    localStorage.clear();
    updateUI();
    window.navigate('home');
};

/**
 * HỆ THỐNG THÔNG BÁO
 */
async function fetchNotifications(token) {
    const data = await request('/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (data) {
        const unreadCount = data.filter(n => !n.isRead).length;
        const countEl = document.getElementById('notify-count');
        
        if (unreadCount > 0) {
            countEl.innerText = unreadCount;
            countEl.classList.remove('hidden');
        } else {
            countEl.classList.add('hidden');
        }

        const listEl = document.getElementById('notify-list');
        listEl.innerHTML = data.map(n => `
            <div style="padding: 10px; border-bottom: 1px solid #f1f5f9; font-size: 0.8rem; border-left: 3px solid ${n.type === 'warning' ? '#ef4444' : '#10b981'}; margin-bottom: 5px; background: ${n.isRead ? 'white' : '#f8fafc'}">
                <p style="margin: 0;">${n.message}</p>
                <small style="color: #94a3b8;">${new Date(n.createdAt).toLocaleTimeString('vi-VN')}</small>
            </div>
        `).join('') || '<p style="text-align: center; color: #94a3b8; padding: 20px;">Không có thông báo mới.</p>';
    }
}

window.toggleNotify = async () => {
    const dropdown = document.getElementById('notify-dropdown');
    dropdown.classList.toggle('hidden');
    
    // Nếu đang đóng dropdown thì đánh dấu là đã đọc hết
    if (dropdown.classList.contains('hidden')) {
        const token = localStorage.getItem('token');
        await request('/notifications/read', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        document.getElementById('notify-count').classList.add('hidden');
    }
};

/**
 * HELPER: GỬI REQUEST API
 */
export async function request(url, options = {}) {
    const res = await fetch(url, options);
    
    // Nếu bị Forbidden (403), báo lỗi rõ ràng
    if (res.status === 403) {
        const errorData = await res.json();
        alert(errorData.message || "Bạn không có quyền truy cập!");
        return null;
    }

    if (res.status === 401) {
        localStorage.clear();
        window.navigate('login');
        return null;
    }

    // Kiểm tra nếu phản hồi không phải JSON (tránh lỗi Unexpected token '<')
    const contentType = res.headers.get("content-type");
    if (!contentType || !contentType.includes("application/json")) {
        console.error("Server không trả về JSON tại:", url);
        return null;
    }

    return await res.json();
}

/**
 * KHỞI CHẠY KHI TẢI TRANG
 */
window.onload = () => {
    updateUI();
    const path = window.location.pathname.replace('/', '') || 'home';
    window.navigate(path, {}, false);
};

// Xử lý nút Back/Forward của trình duyệt
window.onpopstate = (event) => {
    if (event.state) {
        window.navigate(event.state.page, event.state.params, false);
    }
};