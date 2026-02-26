import { request } from '../app.js';

export async function init() {
    console.log("Auth Controller đã sẵn sàng.");
}

window.handleLogin = async () => {
    const usernameEl = document.getElementById('login-username');
    const passwordEl = document.getElementById('login-password');
    if (!usernameEl || !passwordEl) return;

    const username = usernameEl.value;
    const password = passwordEl.value;

    const data = await request('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });

    if (data && data.token) {
        // SỬA LỖI TẠI ĐÂY: Lưu đủ 3 thông tin quan trọng
        localStorage.setItem('token', data.token);
        localStorage.setItem('username', data.username);
        localStorage.setItem('role', data.role); // Đảm bảo dòng này hoạt động
        
        alert(`Chào mừng ${data.username}!`);
        window.navigate('home');
    } else {
        alert("Đăng nhập thất bại. Kiểm tra lại tài khoản admin!");
    }
};

window.logout = async () => {
    const token = localStorage.getItem('token');
    
    if (token) {
        // Gọi API logout để Server set isOnline = false
        await request('/auth/logout', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
    }

    localStorage.clear();
    updateUI();
    window.navigate('home');
};

window.handleRegister = async () => {
    const username = document.getElementById('reg-username')?.value;
    const password = document.getElementById('reg-password')?.value;
    const confirm = document.getElementById('reg-confirm')?.value;

    if (password !== confirm) return alert("Mật khẩu không khớp!");

    const data = await request('/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });

    if (data) {
        alert("Đăng ký thành công!");
        window.navigate('login');
    }
};

