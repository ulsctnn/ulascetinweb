(() => {
    'use strict';

    const AUTH_KEY = 'ulasweb.adminAuth';

    const body = document.body;
    const loginScreen = document.getElementById('loginScreen');
    const adminShell = document.getElementById('adminShell');
    const loginForm = document.getElementById('loginForm');
    const loginBtn = document.getElementById('loginBtn');
    const loginError = document.getElementById('loginError');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');

    const refreshBtn = document.getElementById('refreshBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const messagesList = document.getElementById('messagesList');
    const searchInput = document.getElementById('searchInput');
    const statTotal = document.getElementById('statTotal');
    const statUnread = document.getElementById('statUnread');
    const statToday = document.getElementById('statToday');

    let isAuthenticated = false;
    let messages = [];
    let filterText = '';

    /* ===== View state ===== */

    const showLogin = (errorMessage = '') => {
        isAuthenticated = false;
        adminShell.classList.add('hidden');
        adminShell.setAttribute('aria-hidden', 'true');
        loginScreen.classList.remove('hidden');
        loginScreen.setAttribute('aria-hidden', 'false');
        body.classList.add('is-locked');
        loginError.textContent = errorMessage;
        if (errorMessage) loginError.classList.add('shake');
        else loginError.classList.remove('shake');
    };

    const showShell = () => {
        isAuthenticated = true;
        loginScreen.classList.add('hidden');
        loginScreen.setAttribute('aria-hidden', 'true');
        adminShell.classList.remove('hidden');
        adminShell.setAttribute('aria-hidden', 'false');
        body.classList.remove('is-locked');
        loginError.textContent = '';
    };

    /* ===== Auth helpers ===== */

    const getAuth = () => sessionStorage.getItem(AUTH_KEY);

    const authHeader = () => {
        const token = getAuth();
        return token ? { Authorization: `Basic ${token}` } : {};
    };

    const clearAuth = () => {
        sessionStorage.removeItem(AUTH_KEY);
        isAuthenticated = false;
        messages = [];
    };

    /* ===== Render helpers ===== */

    const escapeHtml = (s) =>
        String(s ?? '').replace(/[&<>"']/g, (c) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[c]);

    // Backend always sends UTC-aware ISO 8601; JS converts to local on display.
    const parseDate = (iso) => {
        if (!iso) return null;
        // Fallback for any legacy rows that arrive without timezone info: treat as UTC.
        const s = (typeof iso === 'string' && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(iso))
            ? iso.replace(' ', 'T') + 'Z'
            : iso;
        const d = new Date(s);
        return Number.isNaN(d.getTime()) ? null : d;
    };

    const formatDate = (iso) => {
        const d = parseDate(iso);
        if (!d) return iso || '';
        return d.toLocaleString(undefined, {
            year: 'numeric', month: 'short', day: '2-digit',
            hour: '2-digit', minute: '2-digit',
        });
    };

    const isToday = (iso) => {
        const d = parseDate(iso);
        if (!d) return false;
        const now = new Date();
        return d.getFullYear() === now.getFullYear()
            && d.getMonth() === now.getMonth()
            && d.getDate() === now.getDate();
    };

    const renderStats = () => {
        statTotal.textContent = messages.length;
        statUnread.textContent = messages.filter(m => !m.is_read).length;
        statToday.textContent = messages.filter(m => isToday(m.created_at)).length;
    };

    const renderMessages = () => {
        const filtered = messages.filter(m => {
            if (!filterText) return true;
            const t = filterText.toLowerCase();
            return (m.name || '').toLowerCase().includes(t)
                || (m.email || '').toLowerCase().includes(t)
                || (m.subject || '').toLowerCase().includes(t)
                || (m.message || '').toLowerCase().includes(t);
        });

        if (filtered.length === 0) {
            messagesList.innerHTML = '<p class="empty-state">No messages yet.</p>';
            return;
        }

        messagesList.innerHTML = filtered.map(m => `
            <article class="message-item ${m.is_read ? '' : 'unread'}" data-id="${m.id}">
                <div>
                    <div class="msg-head">
                        <span class="msg-name">${escapeHtml(m.name)}</span>
                        <span class="msg-email"><a href="mailto:${escapeHtml(m.email)}">${escapeHtml(m.email)}</a></span>
                        ${m.is_read ? '' : '<span class="msg-badge">New</span>'}
                    </div>
                    ${m.subject ? `<div class="msg-subject">${escapeHtml(m.subject)}</div>` : ''}
                    <div class="msg-body">${escapeHtml(m.message)}</div>
                </div>
                <div class="msg-meta">
                    <span class="msg-date">${escapeHtml(formatDate(m.created_at))}</span>
                    <div class="msg-actions">
                        ${m.is_read ? '' : `<button class="icon-btn" data-action="read" data-id="${m.id}" title="Mark as read">✓</button>`}
                        <button class="icon-btn icon-danger" data-action="delete" data-id="${m.id}" title="Delete">✕</button>
                    </div>
                </div>
            </article>
        `).join('');
    };

    /* ===== API calls (require auth) ===== */

    const fetchMessages = async () => {
        if (!isAuthenticated) return;
        messagesList.innerHTML = '<p class="empty-state">Loading...</p>';
        try {
            const res = await fetch('/api/admin/messages', { headers: authHeader() });
            if (res.status === 401) {
                clearAuth();
                showLogin('Session expired. Please sign in again.');
                return;
            }
            if (!res.ok) throw new Error('Failed to load');
            messages = await res.json();
            renderStats();
            renderMessages();
        } catch (err) {
            messagesList.innerHTML = '<p class="empty-state">Failed to load messages.</p>';
        }
    };

    const markRead = async (id) => {
        if (!isAuthenticated) return;
        try {
            const res = await fetch(`/api/admin/messages/${id}/read`, {
                method: 'POST',
                headers: authHeader(),
            });
            if (res.status === 401) { clearAuth(); showLogin('Session expired.'); return; }
            if (!res.ok) return;
            const m = messages.find(x => x.id === id);
            if (m) m.is_read = true;
            renderStats();
            renderMessages();
        } catch (_) {}
    };

    const deleteMessage = async (id) => {
        if (!isAuthenticated) return;
        if (!confirm('Delete this message permanently?')) return;
        try {
            const res = await fetch(`/api/admin/messages/${id}`, {
                method: 'DELETE',
                headers: authHeader(),
            });
            if (res.status === 401) { clearAuth(); showLogin('Session expired.'); return; }
            if (!res.ok) return;
            messages = messages.filter(x => x.id !== id);
            renderStats();
            renderMessages();
        } catch (_) {}
    };

    /* ===== Events ===== */

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        e.stopPropagation();

        loginError.textContent = '';
        loginError.classList.remove('shake');

        const username = usernameInput.value.trim();
        const password = passwordInput.value;
        if (!username || !password) {
            showLogin('Please enter both username and password.');
            return;
        }

        const token = btoa(`${username}:${password}`);
        loginBtn.disabled = true;
        loginBtn.textContent = 'Signing in...';

        try {
            const res = await fetch('/api/admin/messages', {
                headers: { Authorization: `Basic ${token}` },
            });

            if (res.status === 401) {
                showLogin('Invalid username or password.');
                passwordInput.value = '';
                passwordInput.focus();
                return;
            }
            if (!res.ok) throw new Error('Server error');

            sessionStorage.setItem(AUTH_KEY, token);
            messages = await res.json();
            showShell();
            renderStats();
            renderMessages();
            loginForm.reset();
        } catch (err) {
            showLogin('Could not reach server. Please try again.');
        } finally {
            loginBtn.disabled = false;
            loginBtn.textContent = 'Sign In';
        }

        return false;
    });

    refreshBtn.addEventListener('click', fetchMessages);

    logoutBtn.addEventListener('click', () => {
        clearAuth();
        showLogin();
        loginForm.reset();
    });

    searchInput.addEventListener('input', (e) => {
        filterText = e.target.value;
        renderMessages();
    });

    messagesList.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const id = parseInt(btn.dataset.id, 10);
        if (btn.dataset.action === 'read') markRead(id);
        if (btn.dataset.action === 'delete') deleteMessage(id);
    });

    /* ===== Boot — assume unauthenticated, validate any saved token ===== */

    const boot = async () => {
        // Always start on login screen with body locked
        showLogin();

        const token = getAuth();
        if (!token) return;

        // Validate the saved token before showing the shell
        try {
            const res = await fetch('/api/admin/messages', {
                headers: { Authorization: `Basic ${token}` },
            });
            if (res.status === 401 || !res.ok) {
                clearAuth();
                return;
            }
            messages = await res.json();
            showShell();
            renderStats();
            renderMessages();
        } catch (_) {
            clearAuth();
        }
    };

    boot();
})();
