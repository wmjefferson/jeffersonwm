// ─── Battalion SPA Router & Core ────────────────────────────────────

import { renderLogin } from './pages/login.js';
import { renderAdmin } from './pages/admin.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderEditor } from './pages/editor.js';
import { renderReports } from './pages/reports.js';
import { renderSettings } from './pages/settings.js';
import { auth, player as playerApi } from './utils/api.js';

const app = document.getElementById('app');
const PUBLIC_PATTERN_PATH = `${import.meta.env.BASE_URL}images/backgrounds/battalion-public-pattern-20260627.jpeg`;
const ADMIN_PATTERN_PATH = `${import.meta.env.BASE_URL}images/backgrounds/A_seamless_square_pattern_tile_2K_20260912193430.jpeg`;

// ─── Toast System ───────────────────────────────────────────────────

let toastContainer = null;

function ensureToastContainer() {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);
  }
  return toastContainer;
}

/**
 * Show an animated toast notification.
 * @param {string} message - Text to display
 * @param {'success'|'warning'|'error'|'info'|'levelup'} type
 */
export function showToast(message, type = 'info') {
  const container = ensureToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;

  const icons = {
    success: '✅',
    warning: '⚠️',
    error: '❌',
    info: 'ℹ️',
    levelup: '🎉'
  };

  toast.innerHTML = `
    <span class="toast__icon">${icons[type] || icons.info}</span>
    <span class="toast__message">${message}</span>
  `;

  container.appendChild(toast);

  // Trigger animation
  requestAnimationFrame(() => {
    toast.classList.add('toast--visible');
  });

  // Auto-dismiss
  setTimeout(() => {
    toast.classList.remove('toast--visible');
    toast.classList.add('toast--exit');
    setTimeout(() => toast.remove(), 400);
  }, 3000);
}

// ─── Loading Spinner ────────────────────────────────────────────────

let loadingOverlay = null;

function ensureLoadingOverlay() {
  if (!loadingOverlay) {
    loadingOverlay = document.createElement('div');
    loadingOverlay.className = 'loading-overlay';
    loadingOverlay.innerHTML = `
      <div class="loading-spinner">
        <div class="spinner-ring"></div>
        <div class="spinner-ring spinner-ring--inner"></div>
        <span class="spinner-icon">⚔️</span>
      </div>
    `;
    document.body.appendChild(loadingOverlay);
  }
  return loadingOverlay;
}

export function showLoading() {
  const overlay = ensureLoadingOverlay();
  overlay.classList.add('loading-overlay--visible');
}

export function hideLoading() {
  if (loadingOverlay) {
    loadingOverlay.classList.remove('loading-overlay--visible');
  }
}

// ─── Router ─────────────────────────────────────────────────────────

export function navigate(hash) {
  window.location.hash = hash;
}

// Cleanup intervals on page switch
let activeIntervals = [];

export function registerInterval(id) {
  activeIntervals.push(id);
}

function clearActiveIntervals() {
  activeIntervals.forEach(id => clearInterval(id));
  activeIntervals = [];
}

async function route() {
  clearActiveIntervals();

  const hash = window.location.hash || '#dashboard';
  const basePath = import.meta.env.BASE_URL || '/';
  const normalizedBasePath = basePath.endsWith('/') ? basePath : `${basePath}/`;
  const currentPath = window.location.pathname.endsWith('/')
    ? window.location.pathname
    : `${window.location.pathname}/`;
  const validPaths = new Set([
    normalizedBasePath,
    `${normalizedBasePath}home/`,
  ]);
  const validHashes = new Set(['#dashboard', '#login', '#admin', '#editor', '#reports', '#settings']);

  if (normalizedBasePath !== '/' && (!validPaths.has(currentPath) || !validHashes.has(hash))) {
    window.location.assign('/404.html');
    return;
  }

  const isPatternRoute = hash === '#dashboard' || hash === '#login';
  document.body.classList.toggle('body--public-dashboard', isPatternRoute);
  const isAdminRoute = ['#admin', '#editor', '#reports', '#settings'].includes(hash);
  document.body.classList.toggle('body--admin', isAdminRoute);

  if (hash === '#login') {
    renderLogin(app);
    return;
  }

  if (hash === '#admin') {
    showLoading();
    try {
      const res = await auth.check();
      if (!res.authenticated) {
        throw new Error('Not authenticated');
      }
      hideLoading();
      renderAdmin(app);
    } catch (e) {
      hideLoading();
      navigate('#login');
    }
    return;
  }

  if (hash === '#editor') {
    showLoading();
    try {
      const res = await auth.check();
      if (!res.authenticated) {
        throw new Error('Not authenticated');
      }
      hideLoading();
      renderEditor(app);
    } catch (e) {
      hideLoading();
      navigate('#login');
    }
    return;
  }

  if (hash === '#reports') {
    showLoading();
    try {
      const res = await auth.check();
      if (!res.authenticated) {
        throw new Error('Not authenticated');
      }
      hideLoading();
      renderReports(app);
    } catch (e) {
      hideLoading();
      navigate('#login');
    }
    return;
  }

  if (hash === '#settings') {
    showLoading();
    try {
      const res = await auth.check();
      if (!res.authenticated) {
        throw new Error('Not authenticated');
      }
      hideLoading();
      renderSettings(app);
    } catch (e) {
      hideLoading();
      navigate('#login');
    }
    return;
  }

  // Default: public dashboard
  renderDashboard(app);
}

// Notification Scheduler
function startNotificationScheduler() {
  setInterval(async () => {
    try {
      const checkRes = await auth.check();
      if (!checkRes.authenticated) return;

      const p = await playerApi.get();
      if (!p.notifications_enabled) return;

      const now = Date.now();
      const interval = p.notification_interval || '2h';
      
      if (interval === 'daily') {
        const times = p.notification_time || '09:00';
        const parts = times.split(',').map(s => s.trim());
        const dateObj = new Date();
        const hrs = String(dateObj.getHours()).padStart(2, '0');
        const mins = String(dateObj.getMinutes()).padStart(2, '0');
        const currentSlot = `${hrs}:${mins}`;

        if (parts.includes(currentSlot)) {
          const dateStr = dateObj.toDateString();
          const lastSentSlotKey = `daily_sent_${dateStr}_${currentSlot}`;
          if (localStorage.getItem(lastSentSlotKey) !== 'true') {
            localStorage.setItem(lastSentSlotKey, 'true');
            triggerCheckInNotification();
          }
        }
      } else {
        const hrsNum = parseInt(interval) || 2;
        const intervalMs = hrsNum * 60 * 60 * 1000;
        const lastSentStr = localStorage.getItem('last_notification_sent');
        const lastSent = lastSentStr ? parseInt(lastSentStr) : 0;

        if (now - lastSent >= intervalMs) {
          localStorage.setItem('last_notification_sent', String(now));
          triggerCheckInNotification();
        }
      }
    } catch (e) {
      console.error('Notification scheduler error:', e);
    }
  }, 60000);
}

/**
 * Point the top-bar account name link to Central Auth (owner/admin) or JeffersonWM Account (user).
 * @param {HTMLAnchorElement|null} nameEl
 * @param {object} authCheck
 */
export function applyAccountLink(accountEl, authCheck) {
  if (!accountEl || !authCheck?.authenticated) return;
  const activeUsername = authCheck.actingPlayer?.username || authCheck.player?.username;
  if (activeUsername) accountEl.textContent = activeUsername;
  const isAdminOrOwner = Boolean(
    authCheck.isOwner ||
    authCheck.player?.role === 'owner' ||
    authCheck.player?.role === 'admin'
  );
  accountEl.href = isAdminOrOwner
    ? 'https://auth.jeffersonwm.com/home'
    : 'https://jeffersonwm.com/account/';
  accountEl.title = isAdminOrOwner ? 'Open Central Auth' : 'Open JeffersonWM Account';
}

function triggerCheckInNotification() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  new Notification("⚔️ Battalion Reminder", {
    body: "Time for a mood check-in! How are you feeling?",
    icon: "/favicon.ico"
  });
}

// ─── Init ───────────────────────────────────────────────────────────

window.addEventListener('hashchange', route);
window.addEventListener('DOMContentLoaded', () => {
  document.documentElement.style.setProperty(
    '--batt-public-pattern-url',
    `url("${PUBLIC_PATTERN_PATH}")`,
  );
  document.documentElement.style.setProperty(
    '--batt-admin-pattern-url',
    `url("${ADMIN_PATTERN_PATH}")`,
  );

  // Apply saved background color
  const savedBg = localStorage.getItem('battalion_bg_color');
  if (savedBg) document.body.style.backgroundColor = savedBg;

  route();
  startNotificationScheduler();
});
