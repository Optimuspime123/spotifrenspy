// DOM Elements
const themeSwitch = document.getElementById('theme-switch');
const cookieFormContainer = document.getElementById('cookie-form-container');
const activityContainer = document.getElementById('activity-container');
const cookieForm = document.getElementById('cookie-form');
const cookieInput = document.getElementById('sp_dc_cookie_input');
const clearCookieBtn = document.getElementById('clear-cookie-btn');
const refreshBtn = document.getElementById('refresh-btn');
const loadingSpinner = document.getElementById('loading-spinner');
const errorMessageDiv = document.getElementById('error-message');
const activityList = document.getElementById('activity-list');
const COOKIE_KEY = 'spotify_sp_dc_cookie';

// THEME MANAGEMENT
const getPreferredTheme = () => localStorage.getItem('theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const setTheme = (theme) => {
    document.documentElement.setAttribute('data-mdb-theme', theme);
    localStorage.setItem('theme', theme);
    if (themeSwitch) themeSwitch.checked = (theme === 'dark');
};
if (themeSwitch) {
    themeSwitch.addEventListener('change', () => setTheme(themeSwitch.checked ? 'dark' : 'light'));
    setTheme(getPreferredTheme());
}

// TIME FORMATTING
const timeAgo = (timestamp) => {
    if (!timestamp) return 'N/A';
    const now = new Date();
    const past = new Date(timestamp);
    const seconds = Math.floor((now - past) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + "y";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + "mo";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + "d";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + "h";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + "m";
    return "now";
};

// API & RENDERING LOGIC
async function fetchActivity() {
    const storedCookie = localStorage.getItem(COOKIE_KEY);
    if (!storedCookie) {
        showView('form');
        return;
    }
    showView('activity');
    setLoading(true);
    setError(null);
    activityList.innerHTML = '';
    try {
        const response = await fetch('/api/activity', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sp_dc_cookie: storedCookie })
        });
        const data = await response.json();
        if (!response.ok) {
            // Only clear if auth failed
            if (response.status === 401) localStorage.removeItem(COOKIE_KEY);
            throw new Error(data.error || 'An unknown error occurred.');
        }
        renderActivity(data.friends);
    } catch (error) {
        setError(error.message);
        if (!localStorage.getItem(COOKIE_KEY)) showView('form');
    } finally {
        setLoading(false);
    }
}

function renderActivity(friends) {
    const empty = document.getElementById('empty');
    if (!friends || friends.length === 0) {
        activityList.innerHTML = '';
        if (empty) empty.classList.remove('d-none');
        return;
    }
    if (empty) empty.classList.add('d-none');

    // Simple HTML escape function to prevent XSS
    const escapeHtml = (text) => {
        if (!text) return '';
        return String(text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    };

    const html = friends.map(friend => {
        const fullDate = friend.timestamp ? new Date(friend.timestamp).toLocaleString() : 'N/A';
        const userUrl = escapeHtml(friend.user_url);
        const userName = escapeHtml(friend.user_name);
        const userImage = escapeHtml(friend.user_image_url);
        const trackUrl = escapeHtml(friend.track_url);
        const trackName = escapeHtml(friend.track_name);
        const artistName = escapeHtml(friend.artist_name);
        const contextUrl = escapeHtml(friend.context_url);
        const contextName = escapeHtml(friend.context_name);

        return `
        <div class="col-lg-6 col-xl-6">
            <div class="card glass lg-surface lg-hover h-100">
                <div class="card-body d-flex align-items-center p-3">
                    <a href="${userUrl}" target="_blank" aria-label="${userName}" style="position: relative;">
                        <img src="${userImage}" class="avatar me-4" alt="${userName}" />
                        <div style="position: absolute; bottom: 0; right: 1.5rem; width: 14px; height: 14px; background: #1DB954; border: 2px solid #121212; border-radius: 50%;"></div>
                    </a>
                    <div class="flex-grow-1 overflow-hidden">
                        <div class="d-flex justify-content-between align-items-baseline mb-1">
                            <a href="${userUrl}" target="_blank" class="text-truncate" style="font-weight: 800; font-size: 1.1rem; max-width: 70%;">${userName}</a>
                            <small class="text-muted" data-mdb-toggle="tooltip" title="${fullDate}" style="font-weight: 600; font-size: 0.85rem;"><i class="far fa-clock me-1"></i>${timeAgo(friend.timestamp)}</small>
                        </div>
                        <div class="text-truncate mb-1">
                            <a href="${trackUrl}" target="_blank" class="track-link">${trackName}</a>
                        </div>
                        <div class="text-truncate text-muted" style="font-size: 0.95rem;">
                            ${artistName}
                        </div>
                        <div class="mt-2 pt-2 border-top border-secondary border-opacity-25 d-flex align-items-center gap-2">
                                <i class="fas fa-compact-disc fa-spin" style="animation-duration: 3s; color: var(--spotify-green);"></i>
                                <a href="${contextUrl}" target="_blank" class="context-link text-truncate">${contextName}</a>
                        </div>
                    </div>
                </div>
            </div>
        </div>`;
    }).join('');
    activityList.innerHTML = html;
    if (typeof mdb !== 'undefined') {
        document.querySelectorAll('[data-mdb-toggle="tooltip"]').forEach(el => new mdb.Tooltip(el));
    }
}

// UI STATE
const showView = (view) => {
    if (cookieFormContainer) cookieFormContainer.classList.toggle('d-none', view !== 'form');
    if (activityContainer) activityContainer.classList.toggle('d-none', view !== 'activity');
};
const setLoading = (isLoading) => {
    if (loadingSpinner) loadingSpinner.classList.toggle('d-none', !isLoading);
};
const setError = (message) => {
    if (errorMessageDiv) {
        errorMessageDiv.textContent = message ? `Error: ${message}` : '';
        errorMessageDiv.classList.toggle('d-none', !message);
    }
};

// EVENT LISTENERS
if (cookieForm) {
    cookieForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const cookieValue = cookieInput.value.trim();
        if (cookieValue) {
            localStorage.setItem(COOKIE_KEY, cookieValue);
            cookieInput.value = '';
            fetchActivity();
        }
    });
}
if (clearCookieBtn) {
    clearCookieBtn.addEventListener('click', () => {
        localStorage.removeItem(COOKIE_KEY);
        showView('form');
        setError(null);
    });
}
if (refreshBtn) {
    refreshBtn.addEventListener('click', fetchActivity);
}

// INITIAL LOAD
document.addEventListener('DOMContentLoaded', () => {
    if (localStorage.getItem(COOKIE_KEY)) {
        fetchActivity();
    } else {
        showView('form');
    }
    if (typeof mdb !== 'undefined') {
        document.querySelectorAll('[data-mdb-input-init]').forEach((input) => { new mdb.Input(input).init(); });
    }
});
