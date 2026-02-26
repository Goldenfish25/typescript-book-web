import { request } from '../app.js';

export async function init() {
    const role = localStorage.getItem('role');
    // Kiểm tra quyền nghiêm ngặt dành cho Admin tại Đà Nẵng
    if (role !== 'admin') {
        alert("Luan ơi, khu vực này chỉ dành cho Admin tại Da Nang thôi!");
        return window.navigate('home');
    }
    await fetchAdminBooks(); // Mặc định tải tab sách đầu tiên
}

/**
 * LOGIC CHUYỂN TAB & NẠP DỮ LIỆU
 */
window.switchTab = async (tab) => {
    // 1. Hiển thị UI Tab
    document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    
    document.getElementById(`tab-${tab}`).classList.remove('hidden');
    
    // Đảm bảo event.target tồn tại khi nhấn nút
    if (event && event.target) {
        event.target.classList.add('active');
    }

    // 2. Gọi API tương ứng khi chuyển tab
    if (tab === 'books') await fetchAdminBooks();
    if (tab === 'users') await fetchAdminUsers();
    if (tab === 'reviews') await fetchAdminReviews();
    if(tab === 'dashboard') await fetchDashboardStats();
};

/** QUẢN LÝ SÁCH **/
async function fetchAdminBooks() {
    const data = await request('/books?limit=100');
    const container = document.getElementById('admin-book-list');
    if (data && container) {
        container.innerHTML = data.books.map(book => `
            <tr>
                <td><code>${book.isbn}</code></td>
                <td><strong>${book.title}</strong></td>
                <td>${book.author}</td>
                <td style="text-align: center;">
                    <button class="btn-outline" onclick="window.navigate('details', { isbn: '${book.isbn}' })">Xem</button>
                    <button class="btn-danger" onclick="window.handleDeleteBook('${book.isbn}')">Xóa</button>
                </td>
            </tr>
        `).join('');
    }
}

/** QUẢN LÝ NGƯỜI DÙNG (Cập nhật hiển thị Ban) **/
async function fetchAdminUsers() {
    const token = localStorage.getItem('token');
    
    const users = await request('/users', {
        headers: { 'Authorization': `Bearer ${token}` }
    });

    console.log("Dữ liệu User nhận được:", users);

    const container = document.getElementById('admin-user-list');
    if (users && container) {
        container.innerHTML = users.map(u => `
            <tr>
                <td>${u.username}</td>
                <td><span class="badge">${u.role}</span></td>
                <td>
                    <span class="${u.isBanned ? 'status-banned' : 'status-active'}">
                        ${u.isBanned ? '🚫 Đã khóa' : '✅ Hoạt động'}
                    </span>
                </td>
                <td style="text-align: center; display: flex; gap: 5px; justify-content: center;">
                    <button class="btn-outline" onclick="window.toggleRole('${u._id}', '${u.role}')">Đổi quyền</button>
                    <button class="${u.isBanned ? 'btn-primary' : 'btn-danger'}" 
                            onclick="window.toggleBanUser('${u._id}')" 
                            style="min-width: 90px;">
                        ${u.isBanned ? 'Mở khóa' : 'Ban User'}
                    </button>
                    <button class="btn-danger" onclick="window.deleteUser('${u._id}')">Xóa</button>
                </td>
            </tr>
        `).join('');
    } else {
        console.error("Không thể tải danh sách người dùng hoặc không tìm thấy thẻ HTML.");
    }
}

/** QUẢN LÝ ĐÁNH GIÁ **/
async function fetchAdminReviews() {
    const token = localStorage.getItem('token');
    const reviews = await request('/reviews/admin/all', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    const container = document.getElementById('admin-review-list');
    if (reviews && container) {
        container.innerHTML = reviews.map(r => `
            <div class="admin-rev-card">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <strong>${r.user?.username || 'Ẩn danh'}</strong>
                    <button class="btn-danger" style="padding:4px 8px;" onclick="window.deleteReview('${r._id}')">Xóa</button>
                </div>
                <p style="margin:8px 0; font-size:0.9rem;">Sách: <i>${r.book?.title}</i></p>
                <p>"${r.content}"</p>
            </div>
        `).join('');
    }
}

/** CÁC HÀM XỬ LÝ (Window Scope) **/

window.toggleBanUser = async (id) => {
    const userRow = document.querySelector(`button[onclick*="${id}"]`).closest('tr');
    const isCurrentlyActive = userRow.innerText.includes('Hoạt động');
    
    let reason = "";
    if (isCurrentlyActive) {
        reason = prompt("Luan ơi, nhập lý do khóa tài khoản này nhé:");
        if (reason === null) return; // Nhấn Cancel thì dừng
    }

    const token = localStorage.getItem('token');
    const data = await request(`/users/${id}/ban`, {
        method: 'PATCH',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ reason: reason || "Vi phạm quy định." })
    });

    if (data) {
        alert(data.message);
        fetchAdminUsers(); 
    }
};

window.toggleRole = async (id, currentRole) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    const token = localStorage.getItem('token');
    const data = await request(`/users/${id}/role`, {
        method: 'PATCH',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ role: newRole })
    });

    if (data) {
        alert("Đã cập nhật vai trò thành công!");
        fetchAdminUsers();
    }
};

window.deleteUser = async (id) => {
    if (!confirm("Xóa vĩnh viễn người dùng này?")) return;
    const token = localStorage.getItem('token');
    const data = await request(`/users/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
    });
    if (data) fetchAdminUsers();
};

window.handleDeleteBook = async (isbn) => {
    if (!confirm(`Bạn có chắc muốn xóa cuốn sách có ISBN: ${isbn}?`)) return;
    const token = localStorage.getItem('token');
    const data = await request(`/books/${isbn}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
    });
    if (data) fetchAdminBooks();
};

/**
 * Nạp toàn bộ chỉ số cho Dashboard
 */
async function fetchDashboardStats() {
    const token = localStorage.getItem('token');
    
    // Gọi API thống kê tổng hợp từ Backend
    const data = await request('/admin/stats', {
        headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!data) {
        console.error("Không thể nạp dữ liệu thống kê Dashboard.");
        return;
    }

    // 1. CẬP NHẬT CÁC THẺ CHỈ SỐ NHANH (QUICK STATS)
    
    // Thẻ Người dùng
    document.getElementById('stat-users-total').innerText = data.users.total.toLocaleString();
    const onlineEl = document.getElementById('stat-users-online');
    onlineEl.innerText = `${data.users.online} đang trực tuyến`;
    onlineEl.style.color = data.users.online > 0 ? '#10b981' : '#64748b';

    // Thẻ Lượt xem (Sử dụng định dạng số có dấu phẩy)
    document.getElementById('stat-books-views').innerText = data.books.views.toLocaleString();

    // Thẻ Đánh giá chờ duyệt (Cảnh báo nếu > 0)
    const pendingEl = document.getElementById('stat-reviews-pending');
    pendingEl.innerText = data.reviews.pending;
    const pendingCard = pendingEl.closest('.stat-card');
    if (data.reviews.pending > 0) {
        pendingCard.classList.add('pulse-warning'); // Thêm hiệu ứng nếu Luan cần xử lý gấp
    } else {
        pendingCard.classList.remove('pulse-warning');
    }

    // Thẻ Tài khoản bị khóa
    document.getElementById('stat-users-banned').innerText = data.users.banned;

    // 2. VẼ BIỂU ĐỒ THỂ LOẠI (PURE CSS BAR CHART)
    
    const chartContainer = document.getElementById('category-chart-bars');
    const totalBooks = data.books.total;

    if (data.categories && data.categories.length > 0) {
        chartContainer.innerHTML = data.categories.map(cat => {
            // Tránh chia cho 0 nếu thư viện chưa có sách
            const percent = totalBooks > 0 ? Math.round((cat.count / totalBooks) * 100) : 0;
            
            return `
                <div class="chart-item" style="margin-bottom: 20px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 0.9rem;">
                        <span style="font-weight: 600; color: #334155;">${cat._id || 'Chưa phân loại'}</span>
                        <span style="color: var(--primary); font-weight: bold;">${cat.count} cuốn (${percent}%)</span>
                    </div>
                    <div class="progress-bg" style="width: 100%; height: 10px; background: #f1f5f9; border-radius: 5px; overflow: hidden;">
                        <div class="progress-fill" 
                             style="width: ${percent}%; height: 100%; background: var(--primary); border-radius: 5px; transition: width 1s ease-out;">
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    } else {
        chartContainer.innerHTML = `<p style="color: #94a3b8; text-align: center;">Chưa có dữ liệu phân loại sách.</p>`;
    }
}


window.openAddBookModal = () => document.getElementById('add-book-modal').classList.remove('hidden');
window.closeAddBookModal = () => document.getElementById('add-book-modal').classList.add('hidden');