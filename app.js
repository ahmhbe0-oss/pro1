// DOM Elements
const views = {
    auth: document.getElementById('auth-view'),
    dashboard: document.getElementById('dashboard-view'),
    profile: document.getElementById('profile-view'),
    admin: document.getElementById('admin-view')
};

// Utils
const generateId = () => Math.random().toString(36).substr(2, 9);
const getParams = () => new URLSearchParams(window.location.search);
const showToast = (message) => {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerText = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 100);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
};

// Data Manager
const Data = {
    getUsers: () => JSON.parse(localStorage.getItem('eslaakly_users') || '[]'),
    setUsers: (users) => localStorage.setItem('eslaakly_users', JSON.stringify(users)),
    getMessages: () => JSON.parse(localStorage.getItem('eslaakly_messages') || '[]'),
    setMessages: (msgs) => localStorage.setItem('eslaakly_messages', JSON.stringify(msgs)),

    findUser: (username) => Data.getUsers().find(u => u.username === username),

    register: (username, password) => {
        const users = Data.getUsers();
        if (users.find(u => u.username === username)) {
            return { success: false, error: 'اسم المستخدم موجود بالفعل' };
        }
        const newUser = { id: generateId(), username, password, joined: new Date().toISOString() };
        users.push(newUser);
        Data.setUsers(users);
        return { success: true, user: newUser };
    },

    login: (username, password) => {
        const user = Data.findUser(username);
        if (!user || user.password !== password) {
            return { success: false, error: 'بيانات الدخول غير صحيحة' };
        }
        return { success: true, user };
    },

    sendMessage: (toUsername, content) => {
        const user = Data.findUser(toUsername);
        if (!user) return { success: false, error: 'المستخدم غير موجود' };

        const messages = Data.getMessages();
        messages.push({
            id: generateId(),
            to: user.username,
            content,
            date: new Date().toISOString(),
            read: false
        });
        Data.setMessages(messages);
        return { success: true };
    },

    getMyMessages: (username) => {
        return Data.getMessages().filter(m => m.to === username).reverse();
    },

    deleteUser: (username) => {
        let users = Data.getUsers().filter(u => u.username !== username);
        Data.setUsers(users);
        let messages = Data.getMessages().filter(m => m.to !== username);
        Data.setMessages(messages);
        return { success: true };
    },

    deleteMessage: (msgId) => {
        let messages = Data.getMessages().filter(m => m.id !== msgId);
        Data.setMessages(messages);
        return { success: true };
    }
};

// App Logic
const App = {
    currentUser: JSON.parse(localStorage.getItem('eslaakly_current_user')),

    init: () => {
        // Re-fetch views in case DOM wasn't ready (though DOMContentLoaded handles this)
        views.auth = document.getElementById('auth-view');
        views.dashboard = document.getElementById('dashboard-view');
        views.profile = document.getElementById('profile-view');
        views.admin = document.getElementById('admin-view');

        const urlParams = getParams();
        const profileUser = urlParams.get('u');

        if (profileUser) {
            App.renderProfile(profileUser);
        } else {
            if (App.currentUser) {
                if (App.currentUser.username === 'admin') {
                    App.renderAdmin();
                } else {
                    App.renderDashboard();
                }
            } else {
                App.renderAuth();
            }
        }
    },

    login: (username, password) => {
        // Hardcoded Admin Check
        if (username === 'admin' && password === 'admin123') {
            const adminUser = { username: 'admin', isAdmin: true };
            localStorage.setItem('eslaakly_current_user', JSON.stringify(adminUser));
            App.currentUser = adminUser;
            App.renderAdmin();
            showToast('تم تسجيل الدخول كمدير للنظام');
            return;
        }

        const res = Data.login(username, password);
        if (res.success) {
            localStorage.setItem('eslaakly_current_user', JSON.stringify(res.user));
            App.currentUser = res.user;
            App.renderDashboard();
            showToast('تم تسجيل الدخول بنجاح');
        } else {
            showToast(res.error);
        }
    },

    register: (username, password) => {
        const res = Data.register(username, password);
        if (res.success) {
            localStorage.setItem('eslaakly_current_user', JSON.stringify(res.user));
            App.currentUser = res.user;
            App.renderDashboard();
            showToast('تم إنشاء الحساب بنجاح');
        } else {
            showToast(res.error);
        }
    },

    logout: () => {
        localStorage.removeItem('eslaakly_current_user');
        App.currentUser = null;
        App.renderAuth();
        showToast('تم تسجيل الخروج');
    },

    // Renders
    hideAll: () => {
        Object.values(views).forEach(el => {
            if (el) el.classList.add('hidden');
        });
    },

    renderAuth: () => {
        App.hideAll();
        if (views.auth) views.auth.classList.remove('hidden');
    },

    renderDashboard: () => {
        App.hideAll();
        if (App.currentUser && App.currentUser.username === 'admin') {
            App.renderAdmin();
            return;
        }

        if (views.dashboard) {
            views.dashboard.classList.remove('hidden');
            document.getElementById('user-welcome').innerText = `أهلاً، ${App.currentUser.username}`;

            // Load messages
            const msgs = Data.getMyMessages(App.currentUser.username);
            const list = document.getElementById('message-list');
            list.innerHTML = '';

            if (msgs.length === 0) {
                list.innerHTML = '<div class="empty-state">لا توجد رسائل بعد... شارك رابطك!</div>';
            } else {
                msgs.forEach(m => {
                    const el = document.createElement('div');
                    el.className = 'message-card';
                    el.innerHTML = `
                        <div class="message-content">${m.content}</div>
                        <div class="message-date">${new Date(m.date).toLocaleString('ar-EG')}</div>
                    `;
                    list.appendChild(el);
                });
            }
        }
    },

    renderProfile: (username) => {
        App.hideAll();
        if (views.profile) {
            views.profile.classList.remove('hidden');
            const user = Data.findUser(username);
            const nameEl = document.getElementById('profile-name');
            if (user) {
                nameEl.innerText = user.username;
                document.getElementById('profile-avatar').innerText = user.username.charAt(0).toUpperCase();
                document.getElementById('message-form').classList.remove('hidden');
            } else {
                nameEl.innerText = 'مستخدم غير موجود';
                document.getElementById('message-form').classList.add('hidden');
            }
        }
    },

    renderAdmin: () => {
        App.hideAll();
        if (views.admin) {
            views.admin.classList.remove('hidden');

            // Stats
            const users = Data.getUsers();
            const messages = Data.getMessages();
            const statUsers = document.getElementById('stat-users');
            const statMessages = document.getElementById('stat-messages');

            if (statUsers) statUsers.innerText = users.length;
            if (statMessages) statMessages.innerText = messages.length;

            // Users Text
            const usersList = document.getElementById('admin-users-list');
            if (usersList) {
                usersList.innerHTML = '';
                users.forEach(u => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${u.username} <span class="badge badge-user">مستخدم</span></td>
                        <td>${new Date(u.joined).toLocaleDateString('ar-EG')}</td>
                        <td><button class="btn-delete" onclick="App.deleteUser('${u.username}')">حذف</button></td>
                    `;
                    usersList.appendChild(tr);
                });
            }

            // Messages List
            const msgsList = document.getElementById('admin-messages-list');
            if (msgsList) {
                msgsList.innerHTML = '';
                // Show last 20 messages reversed
                messages.slice().reverse().slice(0, 20).forEach(m => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${m.to}</td>
                        <td>${m.content}</td>
                        <td style="font-size: 0.8rem;">${new Date(m.date).toLocaleString('ar-EG')}</td>
                        <td><button class="btn-delete" onclick="App.deleteMessage('${m.id}')">حذف</button></td>
                    `;
                    msgsList.appendChild(tr);
                });
            }
        } else {
            console.error('Admin view element not found!');
        }
    },

    copyLink: () => {
        const link = `${window.location.origin}${window.location.pathname}?u=${App.currentUser.username}`;
        navigator.clipboard.writeText(link).then(() => {
            showToast('تم نسخ الرابط! شاركه مع أصدقائك');
        });
    }
};

// Check which page we are on and attach listeners accordingly
document.addEventListener('DOMContentLoaded', () => {
    // Auth Page Listeners
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const toggleBtns = document.querySelectorAll('.toggle-auth');

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            App.login(loginForm.username.value, loginForm.password.value);
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            App.register(registerForm.username.value, registerForm.password.value);
        });
    }

    toggleBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            document.getElementById('auth-login').classList.toggle('hidden');
            document.getElementById('auth-register').classList.toggle('hidden');
        });
    });

    // Dashboard Listeners
    const copyBtn = document.getElementById('copy-link-btn');
    if (copyBtn) copyBtn.addEventListener('click', App.copyLink);

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) logoutBtn.addEventListener('click', App.logout);

    const adminLogoutBtn = document.getElementById('admin-logout-btn');
    if (adminLogoutBtn) adminLogoutBtn.addEventListener('click', App.logout);

    // Profile Listeners
    const msgForm = document.getElementById('message-form');
    if (msgForm) {
        msgForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const urlParams = getParams();
            const to = urlParams.get('u');
            const content = msgForm.content.value;

            if (content.trim()) {
                const res = Data.sendMessage(to, content);
                if (res.success) {
                    showToast('تم إرسال رسالتك بنجاح!');
                    msgForm.reset();
                    // Optional: redirect to home after sending
                    setTimeout(() => {
                        window.location.href = window.location.pathname;
                    }, 2000);
                } else {
                    showToast(res.error);
                }
            }
        });
    }

    // Initialize
    App.init();
});
