import { request } from '../app.js';

export async function init(params) {
    const page = params.page || 1;
    const q = params.q || '';
    const category = params.category || 'all';

    // Đổ lại dữ liệu vào ô nhập nếu người dùng đang tìm kiếm
    const qInput = document.getElementById('search-q');
    if (qInput) qInput.value = q;
    
    await Promise.all([
        fetchAndRenderBooks(page, q, category),
        loadCategories() // Nạp danh sách thể loại động
    ]);
}

/**
 * Lấy danh sách thể loại từ Database để hiển thị vào Dropdown
 */
async function loadCategories() {
    const categories = await request('/books/categories');
    const select = document.getElementById('filter-category');
    if (select && categories) {
        const currentVal = select.value;
        select.innerHTML = '<option value="all">Tất cả thể loại</option>' + 
            categories.map(cat => `<option value="${cat}" ${cat === currentVal ? 'selected' : ''}>${cat}</option>`).join('');
    }
}

/**
 * Gửi yêu cầu lọc tới Backend và hiển thị kết quả
 */
async function fetchAndRenderBooks(page, q, category) {
    const queryStr = `/books?page=${page}&limit=6&q=${q}&category=${category}`;
    const data = await request(queryStr);
    
    if (!data) return;

    const grid = document.getElementById('book-grid');
    if (data.books.length === 0) {
        grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 50px; color: #64748b;">
                            <p style="font-size: 3rem;">🔍</p>
                            <p>Luan ơi, không tìm thấy cuốn sách nào phù hợp rồi!</p>
                          </div>`;
    } else {
        grid.innerHTML = data.books.map(book => `
            <div class="book-card" onclick="window.navigate('details', { isbn: '${book.isbn}' })">
                <img src="${book.image || 'images/default-book.png'}" alt="${book.title}">
                <div class="book-card-info">
                    <span class="badge" style="font-size: 0.7rem; margin-bottom: 5px;">${book.category}</span>
                    <h4>${book.title}</h4>
                    <p>${book.author}</p>
                    <div style="margin-top: 10px; display: flex; justify-content: space-between; align-items: center;">
                        <small style="color: #94a3b8;">👁️ ${book.views || 0}</small>
                        <button class="btn-view" style="padding: 4px 10px; font-size: 0.8rem;">Đọc ngay</button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    renderPagination(data.currentPage, data.totalPages, q, category);
    document.getElementById('total-count').innerText = `Tìm thấy: ${data.totalBooks} cuốn`;
}

/**
 * Xử lý sự kiện khi nhấn nút Tìm kiếm
 */
window.handleSearch = () => {
    const q = document.getElementById('search-q').value;
    const category = document.getElementById('filter-category').value;
    window.navigate('home', { page: 1, q, category });
};

function renderPagination(current, total, q, category) {
    const container = document.getElementById('pagination-controls');
    let html = '';
    for (let i = 1; i <= total; i++) {
        html += `
            <button class="${i === current ? 'active' : ''}" 
                    onclick="window.navigate('home', { page: ${i}, q: '${q}', category: '${category}' })">
                ${i}
            </button>
        `;
    }
    container.innerHTML = html;
}