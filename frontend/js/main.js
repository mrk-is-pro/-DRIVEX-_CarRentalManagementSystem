// DriveX V5 Zenith Edition - Theme Engine & API Helpers

// 1. Initial Theme Set on Load
(function() {
    const savedTheme = localStorage.getItem('drivex-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
})();

const apiCall = async (endpoint, method = 'GET', body = null) => {
    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const options = { method, headers };
    if (body) options.body = JSON.stringify(body);

    try {
        const res = await fetch(`http://localhost:3000${endpoint}`, options);
        if (res.status === 401 || res.status === 403) {
            if (token) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = '/login.html';
                return;
            }
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Server Internal Error');
        return data;
    } catch (err) { throw err; }
};

const showToast = (message, isError = false) => {
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        toast.className = 'toast';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.background = isError ? 'var(--danger)' : 'var(--gold)';
    toast.style.color = isError ? '#fff' : '#000';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 4000);
};

const checkAuth = () => {
    const user = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');
    if (!user || !token) window.location.href = '/login.html';
    return user;
};

const updateNavbar = () => {
    const user = JSON.parse(localStorage.getItem('user'));
    const navRight = document.getElementById('nav-right');
    if (!navRight) return;

    const theme = document.documentElement.getAttribute('data-theme') || 'dark';
    const themeIcon = theme === 'dark' ? '☀️' : '🌙';

    let userSection = `
        <a href="/login.html" class="btn btn-primary" style="padding: 0.6rem 1.4rem; font-size: 0.8rem;">Access Platform</a>
    `;

    if (user) {
        const dashboardLink = user.role === 'admin' ? '/admin_dashboard.html' : '/customer_dashboard.html';
        userSection = `
            <div style="display: flex; align-items: center; gap: 2rem;">
                <span style="color:var(--text-muted); font-weight:700; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 2px;">LOGGED IN: ${user.name.split(' ')[0]}</span>
                <a href="${dashboardLink}" class="btn btn-outline" style="padding: 0.5rem 1rem; font-size: 0.75rem;">Dashboard</a>
                <button onclick="logout()" class="btn btn-primary" style="padding: 0.5rem 1rem; font-size: 0.75rem;">Exit</button>
            </div>
        `;
    }

    navRight.innerHTML = `
        <div style="display: flex; align-items: center; gap: 1.5rem;">
            <button class="theme-toggle" onclick="toggleTheme()">${themeIcon}</button>
            ${userSection}
        </div>
    `;
};

const toggleTheme = () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('drivex-theme', newTheme);
    
    // Refresh Navbar to update icon
    updateNavbar();
};

const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
};
