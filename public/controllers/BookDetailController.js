import { request } from '../app.js';

/**
 * Khởi chạy khi người dùng xem chi tiết sách
 */
export async function init(params) {
    const isbn = params.isbn;
    if (!isbn) return window.navigate('home');

    // Chạy song song để tối ưu tốc độ
    await Promise.all([
        loadBookDetails(isbn),
        loadReviews(isbn, 1),
        checkWishlistStatus(isbn),
        loadReadingProgress(isbn)
    ]);

    // Đưa hàm nạp review ra toàn cục để các nút phân trang có thể gọi
    window.loadReviews = loadReviews;
}

/**
 * Tải thông tin sách và các chỉ số Dashboard mới
 */
async function loadBookDetails(isbn) {
    try {
        const book = await request(`/books/${isbn}`);
        if (!book) return;

        const updateText = (id, text) => {
            const el = document.getElementById(id);
            if (el) el.innerText = text;
        };

        updateText('book-title', book.title);
        updateText('book-author', book.author);
        updateText('book-description', book.description || "Chưa có mô tả.");
        updateText('detail-isbn', `ISBN: ${book.isbn}`);
        updateText('avg-score', `${book.average_score || 0} ⭐`);
        updateText('total-reviews', `${book.review_count || 0} đánh giá`);
        
        // Cập nhật lượt xem và thể loại
        updateText('book-views', `${book.views || 0} lượt xem`);
        updateText('book-category', book.category || "Chưa phân loại");

        const imgEl = document.getElementById('detail-img');
        if (imgEl) imgEl.src = book.image || 'images/default-book.png';

        // Render mục lục chương
        const chapterList = document.getElementById('chapter-list');
        if (chapterList && book.chapters) {
            chapterList.innerHTML = book.chapters.map((ch, index) => `
                <li class="chapter-item" id="ch-${ch._id}" onclick="window.viewChapterContent('${isbn}', '${ch._id}')">
                    <span>Chương ${index + 1}: ${ch.title}</span>
                </li>
            `).join('');
        }
    } catch (err) {
        console.error("Lỗi tải chi tiết sách PolyBook:", err);
    }
}

/**
 * Tải tiến độ để xử lý nút "Đọc tiếp"
 */
async function loadReadingProgress(isbn) {
    const token = localStorage.getItem('token');
    if (!token) return;

    const data = await request(`/progress/${isbn}`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });

    if (data && data.lastChapterRead) {
        const btnContainer = document.getElementById('continue-reading-container');
        if (btnContainer) {
            btnContainer.innerHTML = `
                <button class="btn-primary" onclick="window.viewChapterContent('${isbn}', '${data.lastChapterRead}')" style="margin-bottom: 20px; width: 100%;">
                    📖 Đọc tiếp chương vừa xem
                </button>
            `;
            btnContainer.classList.remove('hidden');
        }
    }
}

/**
 * Xem nội dung chương
 */
window.viewChapterContent = async (isbn, chapterId) => {
    const token = localStorage.getItem('token');
    if (!token) {
        alert("Luan ơi, đăng nhập để PolyBook ghi nhớ tiến độ của bạn nhé!");
        return window.navigate('login');
    }

    const data = await request(`/books/${isbn}/chapters/${chapterId}`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` }
    });

    if (data) {
        const contentArea = document.getElementById('chapter-content');
        if (contentArea) {
            contentArea.innerHTML = `
                <h3 style="margin-bottom: 20px; color: var(--primary); border-bottom: 1px solid #eee; padding-bottom: 10px;">
                    ${data.title}
                </h3>
                <div class="reading-text">${data.content}</div>
                <div style="margin-top: 30px; text-align: center;">
                    <button class="btn-outline" onclick="window.handleToggleChapter('${isbn}', '${chapterId}')">
                        ✅ Đánh dấu hoàn thành chương này
                    </button>
                </div>
            `;
            contentArea.scrollIntoView({ behavior: 'smooth' });
        }
    }
};

/**
 * Tải danh sách đánh giá kèm phân trang
 */
async function loadReviews(isbn, page = 1) {
    const container = document.getElementById('reviews-container');
    const pagination = document.getElementById('review-pagination');
    if (!container) return;

    const data = await request(`/reviews/${isbn}?page=${page}&limit=3`);

    if (!data || !data.reviews || data.reviews.length === 0) {
        container.innerHTML = '<p class="text-muted">Chưa có đánh giá nào cho cuốn sách này.</p>';
        if (pagination) pagination.innerHTML = '';
        return;
    }

    container.innerHTML = data.reviews.map(rev => `
        <div class="review-card">
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong>${rev.user?.username || 'Thành viên'}</strong>
                <span style="color: #f59e0b; font-weight: bold;">${'⭐'.repeat(rev.rating)}</span>
            </div>
            <p style="margin-top: 10px; color: #475569;">${rev.content}</p>
            <small class="text-muted">${new Date(rev.createdAt).toLocaleDateString('vi-VN')}</small>
        </div>
    `).join('');

    if (pagination) {
        let html = '';
        for (let i = 1; i <= data.totalPages; i++) {
            html += `<button class="btn-page ${i === data.currentPage ? 'active' : ''}" 
                             onclick="window.loadReviews('${isbn}', ${i})">${i}</button>`;
        }
        pagination.innerHTML = html;
    }
}

/**
 * Xử lý bật/tắt yêu thích sách
 */
window.handleToggleWishlist = async () => {
    const token = localStorage.getItem('token');
    if (!token) return alert("Luan ơi, bạn cần đăng nhập để lưu sách nhé!");

    const isbnEl = document.getElementById('detail-isbn');
    if (!isbnEl) return;
    const isbn = isbnEl.innerText.replace('ISBN: ', '').trim();

    const data = await request(`/wishlist/toggle/${isbn}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
    });

    if (data) {
        updateWishlistUI(data.added);
    }
};

/**
 * Kiểm tra trạng thái yêu thích khi nạp trang
 */
async function checkWishlistStatus(isbn) {
    const token = localStorage.getItem('token');
    if (!token) return;

    const wishlist = await request('/wishlist', {
        headers: { 'Authorization': `Bearer ${token}` }
    });

    if (wishlist && Array.isArray(wishlist)) {
        const isAdded = wishlist.some(item => item.book && item.book.isbn === isbn);
        updateWishlistUI(isAdded);
    }
}

/**
 * Cập nhật giao diện nút Tim
 */
function updateWishlistUI(isAdded) {
    const btn = document.getElementById('wishlist-btn');
    const icon = document.getElementById('wishlist-icon');
    if (!btn || !icon) return;

    if (isAdded) {
        btn.classList.add('active');
        icon.innerText = '❤️';
    } else {
        btn.classList.remove('active');
        icon.innerText = '🤍';
    }
}

/**
 * Đánh dấu đã đọc chương
 */
window.handleToggleChapter = async (isbn, chapterId) => {
    const token = localStorage.getItem('token');
    if (!token) return;

    const data = await request(`/progress/toggle/${isbn}/${chapterId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
    });
    if (data) {
        alert(`Chúc mừng! Bạn đã hoàn thành ${data.percent}% cuốn sách này.`);
        location.reload();
    }
};

/**
 * Gửi đánh giá mới
 */
window.submitReview = async () => {
    const token = localStorage.getItem('token');
    if (!token) return alert("Vui lòng đăng nhập!");

    const isbnEl = document.getElementById('detail-isbn');
    if (!isbnEl) return;
    const isbn = isbnEl.innerText.replace('ISBN: ', '').trim();
    
    const rating = document.getElementById('rating-input').value;
    const content = document.getElementById('content-input').value;

    if (!content.trim()) return alert("Bạn chưa nhập nội dung.");

    const data = await request(`/reviews/${isbn}`, {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ rating: Number(rating), content })
    });

    if (data) {
        alert("Cảm ơn Luan! Đánh giá của bạn đã giúp PolyBook thêm phong phú.");
        document.getElementById('content-input').value = '';
        await Promise.all([loadBookDetails(isbn), loadReviews(isbn, 1)]);
    }
};