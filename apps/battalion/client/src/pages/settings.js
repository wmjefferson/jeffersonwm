import { player as playerApi, auth, template as templateApi, actions as actionsApi, tasks as tasksApi, habits as habitsApi, emotions as emotionsApi } from '../utils/api.js';
import { navigate, showToast, showLoading, hideLoading, applyAccountLink } from '../main.js';
import { renderReports } from './reports.js';

let playerData = {};
let isOwner = false;

function getMoodEmoji(m) {
  return {
    terrible: '😫',
    miserable: '😢',
    bad: '🙁',
    unpleasant: '😒',
    okay: '😐',
    fine: '🙂',
    good: '😊',
    great: '😁',
    excellent: '🤩',
    fantastic: '🥳'
  }[m] || '😐';
}

export async function renderSettings(container) {
  container.innerHTML = `
    <!-- Status Bar -->
    <div class="status-bar">
      <div class="status-bar__inner">
        <div class="status-bar__mood" id="sb-mood">😐</div>
        <div class="status-bar__rows">
          <div class="status-bar__row status-bar__row--top">
            <a class="status-bar__name" id="sb-account" href="https://jeffersonwm.com/account/" target="_blank" rel="noopener" title="Open Account">Account</a>
            <div class="status-bar__actions">
              <button class="btn btn--ghost btn--sm" id="btn-admin-hub" title="Dashboard">⚔️ Dashboard</button>
              <button class="btn btn--ghost btn--sm" id="btn-public" title="Public View">🌍 Public</button>
              <button class="btn btn--ghost btn--sm" id="btn-editor" title="Data Editor">📝 Data Editor</button>
              <button class="btn btn--ghost btn--sm" id="btn-logout" title="Sign Out">Sign Out</button>
            </div>
          </div>

          <div class="status-bar__row status-bar__row--bottom">
            <div class="status-bar__player">
              <span class="status-bar__rank" id="sb-rank">Hero</span>
              <span class="status-bar__level" id="sb-level">Lv 1</span>
            </div>
            <div class="status-bar__bars">
              <div class="status-bar__bar-group">
                <div class="status-bar__bar-label">
                  <span>❤️ HP</span><span id="sb-hp-text">0/0</span>
                </div>
                <div class="progress-bar progress-bar--sm">
                  <div class="progress-bar__fill progress-bar__fill--hp" id="sb-hp-bar" style="width:0%"></div>
                </div>
              </div>
              <div class="status-bar__bar-group">
                <div class="status-bar__bar-label">
                  <span>🍏 Health Lv <span id="sb-health-level">1</span></span><span id="sb-health-xp-text">0/0</span>
                </div>
                <div class="progress-bar progress-bar--sm">
                  <div class="progress-bar__fill" id="sb-health-xp-bar" style="background:#10b981; width:0%"></div>
                </div>
              </div>
              <div class="status-bar__bar-group">
                <div class="status-bar__bar-label">
                  <span>⚡ XP</span><span id="sb-xp-text">0/0</span>
                </div>
                <div class="progress-bar progress-bar--sm">
                  <div class="progress-bar__fill progress-bar__fill--xp" id="sb-xp-bar" style="width:0%"></div>
                </div>
              </div>
            </div>
            <div class="status-bar__gold" id="sb-gold">💰 0</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Active User Switcher Notice Banner -->
    <div id="acting-user-banner-container"></div>

    <!-- Settings Main Layout -->
    <div class="admin-content">
      <div class="section">
        <div class="settings-tabs" style="display:flex; border-bottom:1px solid #ddd; margin-bottom:16px; flex-wrap:wrap; gap:4px;">
          <button class="settings-tab settings-tab--active" data-tab="general" style="background:none; border:none; padding:8px 16px; font-weight:600; cursor:pointer; font-size:13px; border-bottom:2px solid #333;">⚙️ General</button>
          <button class="settings-tab" data-tab="analytics" style="background:none; border:none; padding:8px 16px; font-weight:600; cursor:pointer; font-size:13px; color:#666; border-bottom:2px solid transparent;">📊 Analytics</button>
          <button class="settings-tab" data-tab="widget" style="background:none; border:none; padding:8px 16px; font-weight:600; cursor:pointer; font-size:13px; color:#0f766e; border-bottom:2px solid transparent;">📱 Android Widget</button>
          <button class="settings-tab" data-tab="template" id="tab-btn-template" style="background:none; border:none; padding:8px 16px; font-weight:600; cursor:pointer; font-size:13px; color:#7e22ce; border-bottom:2px solid transparent; display:none;">⚙️ Template Management</button>
        </div>

        <div class="settings-panes">
          <!-- General Pane -->
          <div class="settings-pane" id="pane-general">
            <!-- Public Share Link Card -->
            <h2 class="section__title" style="margin-bottom:12px;">🌍 Public Profile & Share Link</h2>
            <div style="background:#fafafa; padding:16px; border:1px solid #eee; margin-bottom:24px; width:100%; box-sizing:border-box; display:flex; flex-direction:column; gap:12px;">
              <div class="form-group" style="display:flex; align-items:center; gap:8px;">
                <input type="checkbox" id="settings-is-public" style="width:16px; height:16px; cursor:pointer;" />
                <label for="settings-is-public" style="font-weight:600; cursor:pointer; user-select:none;">Public Profile Enabled (Shareable via unique link)</label>
              </div>

              <div class="form-group" style="display:flex; flex-direction:column; gap:4px;">
                <label class="form-label" style="font-weight:600; font-size:12px;">Your Public Share URL</label>
                <div style="display:flex; gap:6px;">
                  <input class="form-input" type="text" id="settings-share-url" readonly style="padding:6px; border:1px solid #ddd; background:#fff; flex:1; font-family:monospace; font-size:12px;" />
                  <button class="btn btn--secondary btn--sm" type="button" id="btn-copy-share-url" style="cursor:pointer;">📋 Copy</button>
                  <button class="btn btn--ghost btn--sm" type="button" id="btn-open-share-url" style="cursor:pointer;">↗ Open</button>
                </div>
                <span style="font-size:11px; color:#666;">Anyone with this link can view your active quest completions and habit streaks in read-only mode.</span>
              </div>

              <div class="form-group" style="display:flex; flex-direction:column; gap:4px;">
                <label class="form-label" style="font-weight:600; font-size:12px;">Profile Vanity Slug</label>
                <div style="display:flex; gap:6px;">
                  <input class="form-input" type="text" id="settings-slug" placeholder="e.g. wm" style="padding:6px; border:1px solid #ddd; background:#fff; flex:1;" />
                  <button class="btn btn--primary btn--sm" type="button" id="btn-save-slug" style="cursor:pointer;">Save Slug</button>
                </div>
              </div>
            </div>

            <!-- Reminders Card -->
            <h2 class="section__title" style="margin-bottom:12px;">⏰ Browser Reminders</h2>
            <form id="general-settings-form" style="display:flex; flex-direction:column; gap:16px; width:100%; box-sizing:border-box; background:#fafafa; padding:16px; border:1px solid #eee; margin-bottom:24px;">
              <div class="form-group" style="display:flex; align-items:center; gap:8px;">
                <input type="checkbox" id="settings-notifications" style="width:16px; height:16px; cursor:pointer;" />
                <label for="settings-notifications" style="font-weight:600; cursor:pointer; user-select:none;">Enable browser check-in notifications</label>
              </div>

              <div class="form-group" id="group-notification-interval" style="display:flex; flex-direction:column; gap:4px;">
                <label class="form-label" style="font-weight:600; font-size:12px;">Reminder Interval</label>
                <select class="form-select" id="settings-interval" style="padding:6px; border:1px solid #ddd; background:#fff;">
                  <option value="1h">Every 1 hour</option>
                  <option value="2h">Every 2 hours</option>
                  <option value="3h">Every 3 hours</option>
                  <option value="4h">Every 4 hours</option>
                  <option value="daily">Daily at specific times</option>
                </select>
              </div>

              <div class="form-group" id="group-notification-time" style="display:flex; flex-direction:column; gap:4px; display:none;">
                <label class="form-label" style="font-weight:600; font-size:12px;">Daily Times (comma-separated, 24h HH:MM format)</label>
                <input class="form-input" type="text" id="settings-time" placeholder="09:00, 13:00, 18:00, 21:00" style="padding:6px; border:1px solid #ddd;" />
                <span style="font-size:11px; color:#888; line-height:1.3;">List the times of day you want alerts to appear, separated by commas (e.g. 09:00, 12:30, 18:00).</span>
              </div>

              <button class="btn btn--primary" type="submit" style="align-self:flex-start; padding:6px 16px; cursor:pointer;">Save Reminders</button>
            </form>

            <h2 class="section__title" style="margin-bottom:8px;">🎨 Background Color</h2>
            <div id="bg-color-picker" style="display:flex; flex-wrap:wrap; gap:6px; width:100%; box-sizing:border-box; background:#fafafa; padding:12px; border:1px solid #eee;"></div>
          </div>

          <!-- Analytics Pane -->
          <div class="settings-pane" id="pane-analytics" style="display:none;">
            <div id="settings-analytics-container"></div>
          </div>

          <!-- Android Widget Panel Pane -->
          <div class="settings-pane" id="pane-widget" style="display:none;">
            <div id="settings-widget-container"></div>
          </div>

          <!-- Master Template Pane (Owner Only) -->
          <div class="settings-pane" id="pane-template" style="display:none;">
            <div id="settings-template-container"></div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Attach Navigation Listeners
  document.getElementById('btn-admin-hub')?.addEventListener('click', () => navigate('#admin'));
  document.getElementById('btn-public')?.addEventListener('click', () => navigate('#dashboard'));
  document.getElementById('btn-editor')?.addEventListener('click', () => navigate('#editor'));
  document.getElementById('btn-logout')?.addEventListener('click', async () => {
    try { await auth.logout(); } catch (_) {}
    navigate('#login');
  });

  // Check auth level for Owner tab & Accounts/Templates/Draft Switcher
  async function activateSettingsTab(target, extraOptions = {}) {
    const tabs = document.querySelectorAll('.settings-tab');
    tabs.forEach(t => {
      const active = t.dataset.tab === target;
      t.classList.toggle('settings-tab--active', active);
      t.style.borderBottomColor = active ? '#333' : 'transparent';
      if (t.dataset.tab === 'template') t.style.color = active ? '#5b21b6' : '#7e22ce';
      else if (t.dataset.tab === 'widget') t.style.color = active ? '#0f766e' : '#0f766e';
      else t.style.color = active ? '#000' : '#666';
    });

    document.querySelectorAll('.settings-pane').forEach(p => { p.style.display = 'none'; });
    const pane = document.getElementById(`pane-${target}`);
    if (pane) pane.style.display = 'block';

    if (target === 'analytics') {
      const analyticsContainer = document.getElementById('settings-analytics-container');
      analyticsContainer.innerHTML = '<span style="opacity:0.5">Loading reports...</span>';
      await renderReports(analyticsContainer, {
        embedded: true,
        onClear: (updatedPlayer) => {
          if (updatedPlayer) {
            playerData = updatedPlayer;
            updateStatusBar();
          }
        }
      });
    } else if (target === 'widget') {
      const widgetContainer = document.getElementById('settings-widget-container');
      await renderWidgetPanelSettings(widgetContainer);
    } else if (target === 'template') {
      const templateContainer = document.getElementById('settings-template-container');
      await renderTemplateManager(templateContainer);
    }
  }

  async function syncSettingsAuthAndBanner() {
    try {
      const authCheck = await auth.check();
      applyAccountLink(document.getElementById('sb-account'), authCheck);
      if (authCheck?.isOwner) {
        isOwner = true;
        const tTab = document.getElementById('tab-btn-template');
        if (tTab) tTab.style.display = 'inline-block';
      }

      const bannerContainer = document.getElementById('acting-user-banner-container');
      if (bannerContainer) {
        if (authCheck?.isActing) {
          bannerContainer.innerHTML = `
            <div class="acting-banner" style="background:#fef3c7; color:#92400e; padding:10px 20px; border-bottom:2px solid #f59e0b; display:flex; justify-content:space-between; align-items:center; font-size:13px; font-weight:500;">
              <span>👁️ <strong>Active Switcher Context:</strong> Currently inspecting <strong>${authCheck.actingPlayer.username}</strong> ${authCheck.actingPlayer.is_master_template ? '<em>(Master Startup Template)</em>' : `<em>(${authCheck.actingPlayer.role})</em>`}</span>
              <button class="btn btn--primary btn--sm" id="btn-return-my-account" style="background:#b45309; border-color:#b45309; cursor:pointer;">Return to My Account (${authCheck.player.username})</button>
            </div>
          `;
          document.getElementById('btn-return-my-account')?.addEventListener('click', async () => {
            showLoading();
            try {
              await auth.switchUser(null);
              showToast('Returned to your personal account', 'success');
              window.location.reload();
            } catch (err) {
              hideLoading();
              showToast('Failed to return to personal account: ' + err.message, 'error');
            }
          });
        } else {
          bannerContainer.innerHTML = '';
        }
      }
    } catch (_) {}
  }

  await syncSettingsAuthAndBanner();

  // Attach Tab switcher logic
  document.querySelectorAll('.settings-tab').forEach(tab => {
    tab.addEventListener('click', async () => {
      await activateSettingsTab(tab.dataset.tab);
    });
  });

  // Toggle specific times input
  const intervalSelect = document.getElementById('settings-interval');
  const timeGroup = document.getElementById('group-notification-time');
  intervalSelect.addEventListener('change', () => {
    if (intervalSelect.value === 'daily') {
      timeGroup.style.display = 'flex';
    } else {
      timeGroup.style.display = 'none';
    }
  });

  // Load player settings data
  await loadPlayerSettings();

  // Public Profile Handlers
  const isPublicToggle = document.getElementById('settings-is-public');
  if (isPublicToggle) {
    isPublicToggle.addEventListener('change', async () => {
      try {
        const val = isPublicToggle.checked ? 1 : 0;
        await playerApi.update({ is_public: val });
        showToast(`Profile visibility: ${val ? 'Public' : 'Private'}`, 'success');
      } catch (err) {
        showToast('Failed to update visibility: ' + err.message, 'error');
      }
    });
  }

  const copyShareBtn = document.getElementById('btn-copy-share-url');
  if (copyShareBtn) {
    copyShareBtn.addEventListener('click', () => {
      const input = document.getElementById('settings-share-url');
      if (input && input.value) {
        navigator.clipboard.writeText(input.value);
        showToast('Public share link copied to clipboard! 📋', 'success');
      }
    });
  }

  const openShareBtn = document.getElementById('btn-open-share-url');
  if (openShareBtn) {
    openShareBtn.addEventListener('click', () => {
      const input = document.getElementById('settings-share-url');
      if (input && input.value) {
        window.open(input.value, '_blank');
      }
    });
  }

  const saveSlugBtn = document.getElementById('btn-save-slug');
  if (saveSlugBtn) {
    saveSlugBtn.addEventListener('click', async () => {
      const slugVal = document.getElementById('settings-slug')?.value.trim();
      if (!slugVal) {
        showToast('Please enter a vanity slug', 'warning');
        return;
      }
      try {
        const updated = await playerApi.update({ slug: slugVal });
        playerData = updated;
        updateShareUrl();
        showToast('Custom vanity slug saved!', 'success');
      } catch (err) {
        showToast('Failed to save slug: ' + err.message, 'error');
      }
    });
  }

  // Save General settings form handler
  document.getElementById('general-settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const enabled = document.getElementById('settings-notifications').checked;
    const interval = document.getElementById('settings-interval').value;
    let times = document.getElementById('settings-time').value.trim();

    if (enabled && interval === 'daily') {
      if (!times) {
        showToast('Please specify at least one time slot for daily reminders.', 'warning');
        return;
      }
      const parts = times.split(',').map(s => s.trim());
      const isValid = parts.every(p => /^([01]\d|2[0-3]):[0-5]\d$/.test(p));
      if (!isValid) {
        showToast('Invalid time format. Please use HH:MM (e.g. 09:00, 18:30).', 'error');
        return;
      }
      times = parts.join(', ');
    }

    if (enabled && ('Notification' in window)) {
      if (Notification.permission !== 'granted') {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          showToast('Reminder permission denied. Please check browser settings.', 'warning');
        }
      }
    }

    try {
      const updated = await playerApi.update({
        notifications_enabled: enabled ? 1 : 0,
        notification_interval: interval,
        notification_time: times
      });
      playerData = updated;
      showToast('Settings saved successfully!', 'success');
      localStorage.removeItem('last_notification_sent');
      localStorage.removeItem('last_daily_notification_slot');
    } catch (err) {
      showToast('Failed to save settings: ' + err.message, 'error');
    }
  });

  // Background Color Picker
  const BG_COLORS = [
    { value: '#ffffff', label: 'White' },
    { value: '#fafafa', label: 'Snow' },
    { value: '#f5f5f5', label: 'Smoke' },
    { value: '#f0f4f8', label: 'Mist' },
    { value: '#eef2ff', label: 'Lavender' },
    { value: '#eff6ff', label: 'Ice' },
    { value: '#f0fdf4', label: 'Mint' },
    { value: '#fefce8', label: 'Cream' },
    { value: '#fff7ed', label: 'Peach' },
    { value: '#fdf2f8', label: 'Blush' },
    { value: '#f5f3ff', label: 'Lilac' },
    { value: '#ecfeff', label: 'Frost' },
  ];

  const pickerEl = document.getElementById('bg-color-picker');
  const savedBg = localStorage.getItem('battalion_bg_color') || '#ffffff';

  if (pickerEl) {
    pickerEl.innerHTML = BG_COLORS.map(c => {
      const isActive = c.value === savedBg;
      return `<button type="button" class="bg-swatch" data-bg="${c.value}" title="${c.label}" style="
        width:36px; height:36px; border-radius:4px; cursor:pointer;
        border:2px solid ${isActive ? '#333' : '#ccc'};
        background:${c.value};
        display:flex; align-items:center; justify-content:center;
        font-size:14px; transition: border-color 0.15s;
      ">${isActive ? '✓' : ''}</button>`;
    }).join('');

    pickerEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.bg-swatch');
      if (!btn) return;
      const color = btn.dataset.bg;
      localStorage.setItem('battalion_bg_color', color);
      document.body.style.backgroundColor = color;
      pickerEl.querySelectorAll('.bg-swatch').forEach(s => {
        const active = s.dataset.bg === color;
        s.style.borderColor = active ? '#333' : '#ccc';
        s.textContent = active ? '✓' : '';
      });
      showToast(`Background set to ${btn.title}`, 'info');
    });
  }

  document.body.style.backgroundColor = savedBg;
}

function updateShareUrl() {
  const input = document.getElementById('settings-share-url');
  if (!input) return;
  const slug = playerData.slug || playerData.username || 'wm';
  const url = `${window.location.origin}${window.location.pathname}?user=${encodeURIComponent(slug)}#dashboard`;
  input.value = url;
}

async function loadPlayerSettings() {
  try {
    playerData = await playerApi.get();

    const notifyInput = document.getElementById('settings-notifications');
    const intervalSelect = document.getElementById('settings-interval');
    const timeInput = document.getElementById('settings-time');
    const timeGroup = document.getElementById('group-notification-time');
    const publicInput = document.getElementById('settings-is-public');
    const slugInput = document.getElementById('settings-slug');

    if (notifyInput) notifyInput.checked = !!playerData.notifications_enabled;
    if (intervalSelect) intervalSelect.value = playerData.notification_interval || '2h';
    if (timeInput) timeInput.value = playerData.notification_time || '09:00';
    if (publicInput) publicInput.checked = playerData.is_public !== 0;
    if (slugInput) slugInput.value = playerData.slug || '';

    updateShareUrl();

    if (intervalSelect && intervalSelect.value === 'daily') {
      if (timeGroup) timeGroup.style.display = 'flex';
    }

    updateStatusBar();
  } catch (err) {
    showToast('Failed to retrieve settings: ' + err.message, 'error');
  }
}

function updateStatusBar() {
  const p = playerData;

  const rankEl = document.getElementById('sb-rank');
  const accountEl = document.getElementById('sb-account');
  const levelEl = document.getElementById('sb-level');
  const goldEl = document.getElementById('sb-gold');
  const moodEl = document.getElementById('sb-mood');

  if (rankEl) rankEl.textContent = p.title || 'Recruit';
  if (accountEl && p.username) accountEl.textContent = p.username;
  if (levelEl) levelEl.textContent = `Lv ${p.level || 1}`;
  if (goldEl) goldEl.textContent = `💰 ${p.gold || 0}`;
  if (moodEl) moodEl.textContent = getMoodEmoji(p.current_mood);

  const hp = p.hp || 0, maxHp = p.max_hp || 100;
  const hpPct = Math.min(100, Math.round((hp / maxHp) * 100));
  const hpBar = document.getElementById('sb-hp-bar');
  const hpText = document.getElementById('sb-hp-text');
  if (hpBar) {
    hpBar.style.width = `${hpPct}%`;
    if (hpPct <= 25) hpBar.classList.add('progress-bar__fill--hp-low');
    else hpBar.classList.remove('progress-bar__fill--hp-low');
  }
  if (hpText) hpText.textContent = `${hp}/${maxHp}`;

  const healthLevel = p.health_level || 1;
  const healthXp = p.health_xp || 0;
  const healthXpNext = p.health_xp_to_next || 100;
  const healthPct = Math.min(100, Math.round((healthXp / healthXpNext) * 100));
  const healthLvlText = document.getElementById('sb-health-level');
  const healthXpText = document.getElementById('sb-health-xp-text');
  const healthXpBar = document.getElementById('sb-health-xp-bar');
  if (healthLvlText) healthLvlText.textContent = healthLevel;
  if (healthXpText) healthXpText.textContent = `${healthXp}/${healthXpNext}`;
  if (healthXpBar) healthXpBar.style.width = `${healthPct}%`;

  const xp = p.xp || 0, xpNext = p.xp_to_next || 100;
  const xpPct = Math.min(100, Math.round((xp / xpNext) * 100));
  const xpBar = document.getElementById('sb-xp-bar');
  const xpText = document.getElementById('sb-xp-text');
  if (xpBar) xpBar.style.width = `${xpPct}%`;
  if (xpText) xpText.textContent = `${xp}/${xpNext}`;
}

// ─── Template Management (Owner) ──────────────────────

function tmplDownloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 100);
}

function tmplToCsv(data) {
  if (!data || data.length === 0) return '';
  const skip = ['id', 'rowid', 'is_active', 'times_performed', 'last_performed', 'created_at', 'is_completed_today', 'todayStatus', 'completedToday', 'completionCount'];
  const keys = Object.keys(data[0]).filter(k => !skip.includes(k));
  const escCsv = (val) => {
    if (val == null) return '';
    const s = typeof val === 'object' ? JSON.stringify(val) : String(val);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  };
  return [keys.map(escCsv).join(','), ...data.map(row => keys.map(k => escCsv(row[k])).join(','))].join('\n');
}

function tmplParseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
  }
  result.push(current.trim());
  return result;
}

function tmplParseCsv(text) {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];
  const headers = tmplParseCsvLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = tmplParseCsvLine(lines[i]);
    if (vals.length === 0) continue;
    const obj = {};
    headers.forEach((h, idx) => {
      let v = vals[idx] || '';
      if (v !== '' && !isNaN(Number(v))) v = Number(v);
      obj[h] = v;
    });
    rows.push(obj);
  }
  return rows;
}

async function renderTemplateManager(container) {
  container.innerHTML = '<div style="padding:20px; opacity:0.6;">Loading Template Management data...</div>';

  try {
    const data = await templateApi.get();
    const templatePlayer = data.template.player;
    const changelog = data.changelog || [];

    async function fetchDatasetForTransfer(kind) {
      if (kind === 'actions-master') return { name: 'actions_master', rows: await actionsApi.getAll(null, null, 'master') };
      if (kind === 'actions-draft') return { name: 'actions_draft', rows: await actionsApi.getAll(null, null, 'draft') };
      if (kind === 'actions-all') return { name: 'actions_all', rows: await actionsApi.getAll(null, null, 'all') };
      if (kind === 'tasks') return { name: 'tasks', rows: await tasksApi.getAll() };
      if (kind === 'habits') return { name: 'habits', rows: await habitsApi.getAll() };
      return { name: 'emotions', rows: await emotionsApi.getAll() };
    }

    function renderContent() {
      container.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #ddd; padding-bottom:12px; margin-bottom:16px; flex-wrap:wrap; gap:8px;">
          <div>
            <h2 class="section__title" style="margin:0 0 4px 0;">⚙️ Template Management</h2>
            <p style="margin:0; font-size:12px; color:#666;">
              Manage the Master Startup Template (cloned for newly provisioned users), plus bulk JSON/CSV export and import across datasets.
            </p>
          </div>
          <button class="btn btn--secondary btn--sm" id="btn-export-template-json" style="cursor:pointer; display:flex; align-items:center; gap:4px;">
            ⬇ Export Template JSON
          </button>
        </div>

        <!-- Bulk JSON / CSV Export & Import -->
        <div style="background:#fafafa; border:1px solid #eee; padding:14px 16px; margin-bottom:20px; display:flex; flex-wrap:wrap; align-items:center; gap:10px;">
          <strong style="font-size:13px;">📦 Data Export &amp; Import:</strong>
          <select id="tmpl-transfer-kind" style="font-size:12px; padding:4px 8px; border:1px solid #ccc; background:#fff;">
            <option value="actions-master">Actions (Master)</option>
            <option value="actions-draft">Actions (Draft)</option>
            <option value="actions-all">Actions (All)</option>
            <option value="tasks">Tasks</option>
            <option value="habits">Habits</option>
            <option value="emotions">Emotions</option>
          </select>
          <button type="button" id="btn-tmpl-export-json" style="font-size:12px; padding:4px 10px; cursor:pointer; border:1px solid #aac; background:#eef; border-radius:3px; color:#226;">⬇ Export JSON</button>
          <button type="button" id="btn-tmpl-export-csv" style="font-size:12px; padding:4px 10px; cursor:pointer; border:1px solid #aac; background:#eef; border-radius:3px; color:#226;">⬇ Export CSV</button>
          <label style="font-size:12px; padding:4px 10px; cursor:pointer; border:1px solid #ca8; background:#fef8e8; border-radius:3px; color:#642;">
            ⬆ Import JSON / CSV <input type="file" id="tmpl-import-file" accept=".json,.csv" style="display:none;" />
          </label>
        </div>

        <!-- 1. Baseline Starting Stats -->
        <div style="background:#fafafa; border:1px solid #eee; padding:16px; margin-bottom:20px;">
          <h3 style="margin-top:0; font-size:14px;">1. Baseline Starting Stats</h3>
          <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap:10px;">
            <div>
              <label style="font-size:11px; font-weight:600; color:#555;">💰 Starting Gold</label>
              <input type="number" id="tmpl-gold" value="${templatePlayer.gold ?? 50}" class="form-input" style="padding:4px;" />
            </div>
            <div>
              <label style="font-size:11px; font-weight:600; color:#555;">❤️ Max HP</label>
              <input type="number" id="tmpl-max-hp" value="${templatePlayer.max_hp ?? 100}" class="form-input" style="padding:4px;" />
            </div>
            <div>
              <label style="font-size:11px; font-weight:600; color:#555;">⚡ Energy (0-100)</label>
              <input type="number" id="tmpl-energy" value="${templatePlayer.stat_energy ?? 50}" class="form-input" style="padding:4px;" />
            </div>
            <div>
              <label style="font-size:11px; font-weight:600; color:#555;">😰 Stress (0-100)</label>
              <input type="number" id="tmpl-stress" value="${templatePlayer.stat_stress ?? 30}" class="form-input" style="padding:4px;" />
            </div>
            <div>
              <label style="font-size:11px; font-weight:600; color:#555;">💪 Health (0-100)</label>
              <input type="number" id="tmpl-health" value="${templatePlayer.stat_health ?? 50}" class="form-input" style="padding:4px;" />
            </div>
            <div>
              <label style="font-size:11px; font-weight:600; color:#555;">🧼 Hygiene (0-100)</label>
              <input type="number" id="tmpl-hygiene" value="${templatePlayer.stat_hygiene ?? 50}" class="form-input" style="padding:4px;" />
            </div>
            <div>
              <label style="font-size:11px; font-weight:600; color:#555;">🤝 Social (0-100)</label>
              <input type="number" id="tmpl-social" value="${templatePlayer.stat_social ?? 20}" class="form-input" style="padding:4px;" />
            </div>
            <div>
              <label style="font-size:11px; font-weight:600; color:#555;">🎮 Fun (0-100)</label>
              <input type="number" id="tmpl-fun" value="${templatePlayer.stat_fun ?? 20}" class="form-input" style="padding:4px;" />
            </div>
            <div>
              <label style="font-size:11px; font-weight:600; color:#555;">🎯 Discipline (0-100)</label>
              <input type="number" id="tmpl-discipline" value="${templatePlayer.stat_discipline ?? 20}" class="form-input" style="padding:4px;" />
            </div>
          </div>
          <p style="margin:12px 0 0 0; font-size:11px; color:#666;">
            Starter Quests and Starter Habits are managed under <strong>📝 Data Editor</strong>.
          </p>
        </div>

        <!-- 2. Save Changes to Template -->
        <div style="background:#f5f3ff; border:1px solid #ddd6fe; padding:16px; margin-bottom:24px; display:flex; flex-direction:column; gap:10px;">
          <h3 style="margin:0; font-size:14px; color:#5b21b6;">2. Commit Template Stat Changes</h3>
          <p style="margin:0; font-size:12px; color:#6b21a8;">
            Every save is recorded into the persistent JSON template changelog and dispatched to the JeffersonWM Central Auth history stream.
          </p>
          <div style="display:flex; gap:8px;">
            <input type="text" id="tmpl-change-summary" placeholder="Change summary (e.g. Adjusted starting gold and vitality stats)" class="form-input" style="flex:1;" />
            <button class="btn btn--primary" id="btn-save-template" style="background:#7c3aed; border-color:#7c3aed; cursor:pointer;">
              💾 Save &amp; Log Changes
            </button>
          </div>
        </div>

        <!-- 3. Template JSON Changelog -->
        <div style="background:#fafafa; border:1px solid #eee; padding:16px;">
          <h3 style="margin-top:0; font-size:14px;">📜 Template JSON Changelog (${changelog.length} entries)</h3>
          <div style="max-height:280px; overflow-y:auto;">
            ${changelog.length === 0 ? '<p style="font-size:12px; opacity:0.6;">No changes logged yet.</p>' : `
              <table style="width:100%; border-collapse:collapse; font-size:12px;">
                <thead>
                  <tr style="background:#f3f4f6; text-align:left; border-bottom:1px solid #e5e5e5;">
                    <th style="padding:6px 8px; width:60px;">Version</th>
                    <th style="padding:6px 8px; width:90px;">Author</th>
                    <th style="padding:6px 8px;">Summary</th>
                    <th style="padding:6px 8px; width:130px;">Date</th>
                    <th style="padding:6px 8px; width:60px;">Details</th>
                  </tr>
                </thead>
                <tbody>
                  ${changelog.map(c => `
                    <tr style="border-bottom:1px solid #eee;">
                      <td style="padding:6px 8px; font-weight:600; color:#7c3aed;">v${c.version}</td>
                      <td style="padding:6px 8px;">${c.changed_by}</td>
                      <td style="padding:6px 8px;">${c.change_summary}</td>
                      <td style="padding:6px 8px; font-size:11px; opacity:0.7;">${new Date(c.created_at).toLocaleString()}</td>
                      <td style="padding:6px 8px;">
                        <details style="cursor:pointer;">
                          <summary style="font-size:11px; color:#2563eb;">JSON</summary>
                          <pre style="background:#1e1e1e; color:#a5f3fc; padding:8px; border-radius:4px; font-size:10px; max-width:300px; overflow-x:auto;">${JSON.stringify(typeof c.details === 'string' ? JSON.parse(c.details) : c.details, null, 2)}</pre>
                        </details>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            `}
          </div>
        </div>
      `;

      // Export Template JSON handler
      document.getElementById('btn-export-template-json')?.addEventListener('click', async () => {
        try {
          showToast('Downloading Master Template JSON...', 'info');
          await templateApi.export();
          showToast('Template JSON exported!', 'success');
        } catch (err) {
          showToast('Export failed: ' + err.message, 'error');
        }
      });

      // Bulk Dataset JSON / CSV Export & Import handlers
      document.getElementById('btn-tmpl-export-json')?.addEventListener('click', async () => {
        const kind = document.getElementById('tmpl-transfer-kind')?.value || 'actions-master';
        try {
          const { name, rows } = await fetchDatasetForTransfer(kind);
          const blob = new Blob([JSON.stringify(rows || [], null, 2)], { type: 'application/json' });
          tmplDownloadBlob(blob, `battalion_${name}.json`);
          showToast(`Exported ${(rows || []).length} ${name} as JSON`, 'success');
        } catch (err) {
          showToast('Export failed: ' + err.message, 'error');
        }
      });

      document.getElementById('btn-tmpl-export-csv')?.addEventListener('click', async () => {
        const kind = document.getElementById('tmpl-transfer-kind')?.value || 'actions-master';
        try {
          const { name, rows } = await fetchDatasetForTransfer(kind);
          if (!rows || rows.length === 0) return showToast('Nothing to export', 'warning');
          const csv = tmplToCsv(rows);
          const blob = new Blob([csv], { type: 'text/csv' });
          tmplDownloadBlob(blob, `battalion_${name}.csv`);
          showToast(`Exported ${rows.length} ${name} as CSV`, 'success');
        } catch (err) {
          showToast('Export failed: ' + err.message, 'error');
        }
      });

      document.getElementById('tmpl-import-file')?.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const kind = document.getElementById('tmpl-transfer-kind')?.value || 'actions-master';
        const text = await file.text();
        const isJson = file.name.endsWith('.json');
        try {
          let rows = isJson ? JSON.parse(text) : tmplParseCsv(text);
          if (!Array.isArray(rows)) rows = [rows];
          if (rows.length === 0) return showToast('No data found in file', 'warning');
          if (!confirm(`Import ${rows.length} items into ${kind} from ${file.name}?\n\nDuplicates will be skipped.`)) return;

          let added = 0, skipped = 0;
          for (const row of rows) {
            try {
              if (kind.startsWith('actions')) {
                const payload = { ...row, is_global: true, is_draft: kind === 'actions-draft' ? true : Boolean(row.is_draft) };
                await actionsApi.create(payload);
              } else if (kind === 'tasks') {
                await tasksApi.create(row);
              } else if (kind === 'habits') {
                await habitsApi.create(row);
              } else if (kind === 'emotions') {
                await emotionsApi.create(row);
              }
              added++;
            } catch (_) {
              skipped++;
            }
          }
          showToast(`Imported ${added} (${skipped} skipped)`, added > 0 ? 'success' : 'warning');
        } catch (err) {
          showToast('Import failed: ' + err.message, 'error');
        }
        e.target.value = '';
      });

      // Save Template Handler
      document.getElementById('btn-save-template')?.addEventListener('click', async () => {
        const summary = document.getElementById('tmpl-change-summary')?.value.trim();
        if (!summary) {
          showToast('Please enter a change summary describing your edits', 'warning');
          return;
        }

        // Sync inputs to memory
        const stats = {
          gold: parseInt(document.getElementById('tmpl-gold')?.value, 10) || 50,
          max_hp: parseInt(document.getElementById('tmpl-max-hp')?.value, 10) || 100,
          hp: parseInt(document.getElementById('tmpl-max-hp')?.value, 10) || 100,
          stat_energy: parseInt(document.getElementById('tmpl-energy')?.value, 10) || 50,
          stat_stress: parseInt(document.getElementById('tmpl-stress')?.value, 10) || 30,
          stat_health: parseInt(document.getElementById('tmpl-health')?.value, 10) || 50,
          stat_hygiene: parseInt(document.getElementById('tmpl-hygiene')?.value, 10) || 50,
          stat_social: parseInt(document.getElementById('tmpl-social')?.value, 10) || 20,
          stat_fun: parseInt(document.getElementById('tmpl-fun')?.value, 10) || 20,
          stat_discipline: parseInt(document.getElementById('tmpl-discipline')?.value, 10) || 20
        };

        showLoading();
        try {
          const result = await templateApi.update({
            stats,
            change_summary: summary
          });
          hideLoading();
          showToast(`Master Startup Template updated to v${result.version}!`, 'success');
          // Re-render template manager to reflect new changelog
          await renderTemplateManager(container);
        } catch (err) {
          hideLoading();
          showToast('Failed to update template: ' + err.message, 'error');
        }
      });
    }

    renderContent();

  } catch (err) {
    container.innerHTML = `<div style="padding:20px; color:#ef4444;">Failed to load template data: ${err.message}</div>`;
  }
}

// ─── Android Widget Panel Customizer ──────────────────────

const WIDGET_PANEL_COLORS = [
  { name: 'Midnight', hex: '#16213E' },
  { name: 'Emerald', hex: '#14452F' },
  { name: 'Crimson', hex: '#5C1D24' },
  { name: 'Gold', hex: '#5C4314' },
  { name: 'Amethyst', hex: '#3B1E54' },
  { name: 'Slate', hex: '#1E222A' },
  { name: 'Cyan', hex: '#0D4E56' },
  { name: 'Wine', hex: '#4A1525' }
];

function getDefaultActionIcon(action) {
  const cat = (action.category || '').toLowerCase();
  if (cat.includes('food') || cat.includes('cook')) return '🍽️';
  if (cat.includes('health') || cat.includes('fit') || cat.includes('basic')) return '💚';
  if (cat.includes('hygiene') || cat.includes('clean')) return '🧼';
  if (cat.includes('social')) return '🤝';
  if (cat.includes('work') || cat.includes('productiv') || cat.includes('dev') || cat.includes('study')) return '💻';
  if (cat.includes('creative') || cat.includes('art') || cat.includes('poetry') || cat.includes('photo')) return '🎨';
  if (cat.includes('finance') || cat.includes('money')) return '💰';
  if (cat.includes('leisure') || cat.includes('fun')) return '🎮';
  return '⚔️';
}

function getActionDeltaBadge(action) {
  const parts = [];
  if (action.energy_delta) parts.push(`⚡${action.energy_delta > 0 ? '+' : ''}${action.energy_delta}`);
  if (action.health_delta) parts.push(`❤${action.health_delta > 0 ? '+' : ''}${action.health_delta}`);
  if (action.stress_delta) parts.push(`😰${action.stress_delta > 0 ? '+' : ''}${action.stress_delta}`);
  return parts.slice(0, 2).join(' ') || 'Action';
}

async function renderWidgetPanelSettings(container) {
  container.innerHTML = '<div style="padding:20px; opacity:0.6;">Loading Android Widget Panel config...</div>';

  const esc = (s) => String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  try {
    const [panelConfig, allActions, allEmotions] = await Promise.all([
      playerApi.getWidgetPanel().catch(() => ({ columns: 3, items: [] })),
      actionsApi.getAll().catch(() => []),
      emotionsApi.getAll().catch(() => [])
    ]);

    let columns = Math.min(Math.max(parseInt(panelConfig?.columns, 10) || 3, 2), 4);
    let items = Array.isArray(panelConfig?.items) ? [...panelConfig.items] : [];
    let pickerMode = 'action'; // 'action' | 'emotion'
    let pickerCategory = 'all';
    let pickerSearch = '';
    let activeColor = WIDGET_PANEL_COLORS[0].hex;
    const favSet = new Set(JSON.parse(localStorage.getItem('battalion_fav_actions') || '[]'));

    function render() {
      const actionCats = [...new Set((allActions || []).map(a => a.category).filter(Boolean))].sort();
      const emoCats = [...new Set((allEmotions || []).map(e => e.category_id).filter(Boolean))].sort();
      const activeCats = pickerMode === 'action' ? actionCats : emoCats;

      let pool = [];
      if (pickerMode === 'action') {
        pool = (allActions || []).filter(a => {
          if (pickerCategory === 'favorites' && !favSet.has(a.action_id)) return false;
          if (pickerCategory !== 'all' && pickerCategory !== 'favorites' && a.category !== pickerCategory) return false;
          if (pickerSearch && !a.label.toLowerCase().includes(pickerSearch.toLowerCase())) return false;
          return true;
        });
      } else {
        pool = (allEmotions || []).filter(e => {
          if (pickerCategory !== 'all' && e.category_id !== pickerCategory) return false;
          if (pickerSearch && !e.name.toLowerCase().includes(pickerSearch.toLowerCase())) return false;
          return true;
        });
      }

      container.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #ddd; padding-bottom:12px; margin-bottom:16px; flex-wrap:wrap; gap:8px;">
          <div>
            <h2 class="section__title" style="margin:0 0 4px 0;">📱 Android Action Panel Widget</h2>
            <p style="margin:0; font-size:12px; color:#666;">
              Configure your multi-button <strong>Battalion Action Panel</strong> widget from the web. Add the widget once on Android and tap ↻ on the widget (or open the companion app) to sync.
            </p>
          </div>
          <button class="btn btn--primary btn--sm" id="btn-save-widget-panel" style="background:#0f766e; border-color:#0f766e; cursor:pointer;">💾 Save Widget Panel (${items.length}/24)</button>
        </div>

        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap:16px; align-items:start;">
          <!-- Left: Live Panel Preview & Current Tiles -->
          <div style="background:#fafafa; border:1px solid #eee; padding:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <strong style="font-size:13px;">Panel Preview & Tiles</strong>
              <label style="font-size:12px; display:flex; align-items:center; gap:6px;">
                Columns:
                <select id="wp-columns" style="padding:2px 6px; border:1px solid #ccc; background:#fff;">
                  <option value="2" ${columns === 2 ? 'selected' : ''}>2 cols</option>
                  <option value="3" ${columns === 3 ? 'selected' : ''}>3 cols</option>
                  <option value="4" ${columns === 4 ? 'selected' : ''}>4 cols</option>
                </select>
              </label>
            </div>

            <!-- Simulated Android Widget Frame -->
            <div style="background:#0d1322; border:1px solid #2b3a55; border-radius:12px; padding:10px; margin-bottom:14px;">
              <div style="display:flex; justify-content:space-between; align-items:center; color:#90caf9; font-size:11px; font-weight:700; margin-bottom:8px;">
                <span>⚔ BATTALION PANEL</span>
                <span style="opacity:0.75;">↻ Sync</span>
              </div>
              ${items.length === 0 ? `
                <div style="padding:24px 12px; text-align:center; color:#94a3b8; font-size:12px; border:1px dashed #334155; border-radius:8px;">
                  No buttons added yet. Pick actions or emotions from the right →
                </div>
              ` : `
                <div style="display:grid; grid-template-columns: repeat(${columns}, minmax(0, 1fr)); gap:6px;">
                  ${items.map((it) => `
                    <div style="background:${esc(it.color || '#16213E')}; border:1px solid rgba(144,202,249,0.28); border-radius:8px; padding:8px 6px; color:#fff; text-align:center; min-height:54px; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:2px;">
                      <span style="font-size:14px; line-height:1;">${esc(it.icon || '⚔')}</span>
                      <span style="font-size:11px; font-weight:600; line-height:1.15; word-break:break-word;">${esc(it.label)}</span>
                    </div>
                  `).join('')}
                </div>
              `}
            </div>

            <!-- Editable Tile List -->
            <div style="display:flex; flex-direction:column; gap:6px; max-height:340px; overflow-y:auto;">
              ${items.map((it, idx) => `
                <div style="display:flex; align-items:center; gap:6px; background:#fff; border:1px solid #e5e7eb; padding:6px 8px; border-radius:4px; font-size:12px;">
                  <span style="font-size:14px;">${esc(it.icon || '⚔')}</span>
                  <input type="text" class="wp-tile-label" data-idx="${idx}" value="${esc(it.label)}" style="flex:1; min-width:80px; padding:2px 5px; border:1px solid #ddd; font-size:12px;" />
                  <select class="wp-tile-color" data-idx="${idx}" style="padding:2px 4px; border:1px solid #ddd; font-size:11px; background:#fff;">
                    ${WIDGET_PANEL_COLORS.map(c => `<option value="${c.hex}" ${it.color === c.hex ? 'selected' : ''}>${c.name}</option>`).join('')}
                  </select>
                  <button type="button" class="wp-move-up" data-idx="${idx}" title="Move up" style="cursor:pointer; border:1px solid #ddd; background:#fff; padding:2px 5px;" ${idx === 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" class="wp-move-down" data-idx="${idx}" title="Move down" style="cursor:pointer; border:1px solid #ddd; background:#fff; padding:2px 5px;" ${idx === items.length - 1 ? 'disabled' : ''}>↓</button>
                  <button type="button" class="wp-remove" data-idx="${idx}" title="Remove" style="cursor:pointer; border:1px solid #fca5a5; background:#fef2f2; color:#dc2626; padding:2px 6px;">✕</button>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Right: Action / Emotion Picker -->
          <div style="background:#fafafa; border:1px solid #eee; padding:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
              <strong style="font-size:13px;">Add Shortcuts to Panel</strong>
              <div style="display:flex; gap:4px;">
                <button type="button" class="wp-mode-btn" data-mode="action" style="font-size:11px; padding:3px 8px; cursor:pointer; border:1px solid #0f766e; background:${pickerMode === 'action' ? '#0f766e' : '#fff'}; color:${pickerMode === 'action' ? '#fff' : '#0f766e'}; border-radius:3px;">⚔️ Actions</button>
                <button type="button" class="wp-mode-btn" data-mode="emotion" style="font-size:11px; padding:3px 8px; cursor:pointer; border:1px solid #7c3aed; background:${pickerMode === 'emotion' ? '#7c3aed' : '#fff'}; color:${pickerMode === 'emotion' ? '#fff' : '#7c3aed'}; border-radius:3px;">💭 Emotions</button>
              </div>
            </div>

            <!-- Active Button Accent Color -->
            <div style="margin-bottom:10px;">
              <div style="font-size:11px; color:#555; margin-bottom:4px; font-weight:600;">New Button Color:</div>
              <div style="display:flex; flex-wrap:wrap; gap:6px;">
                ${WIDGET_PANEL_COLORS.map(c => `
                  <button type="button" class="wp-color-pick" data-hex="${c.hex}" title="${c.name}" style="
                    padding:4px 8px; font-size:11px; color:#fff; background:${c.hex}; cursor:pointer;
                    border:2px solid ${activeColor === c.hex ? '#111' : 'transparent'}; border-radius:4px;
                  ">${c.name}</button>
                `).join('')}
              </div>
            </div>

            <div style="display:flex; gap:6px; margin-bottom:8px;">
              <input type="text" id="wp-search" value="${esc(pickerSearch)}" placeholder="Search ${pickerMode}s..." class="form-input" style="flex:1; padding:4px 8px;" />
              <select id="wp-cat" style="padding:4px 6px; border:1px solid #ddd; background:#fff; font-size:12px; max-width:150px;">
                <option value="all">All categories</option>
                ${pickerMode === 'action' ? `<option value="favorites" ${pickerCategory === 'favorites' ? 'selected' : ''}>⭐ Favorites</option>` : ''}
                ${activeCats.map(c => `<option value="${esc(c)}" ${pickerCategory === c ? 'selected' : ''}>${esc(c.replace(/_/g, ' '))}</option>`).join('')}
              </select>
            </div>

            <div style="max-height:360px; overflow-y:auto; border:1px solid #e5e7eb; background:#fff; border-radius:4px;">
              ${pool.length === 0 ? '<div style="padding:16px; text-align:center; color:#888; font-size:12px;">No matching items.</div>' : pool.slice(0, 120).map((entry, idx) => {
                const label = pickerMode === 'action' ? entry.label : entry.name;
                const sub = pickerMode === 'action' ? `${(entry.category || '').replace(/_/g, ' ')} • ${getActionDeltaBadge(entry)}` : (entry.category_id || '').replace(/_/g, ' ');
                const isFav = pickerMode === 'action' && favSet.has(entry.action_id);
                return `
                  <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 10px; border-bottom:1px solid #f3f4f6; font-size:12px;">
                    <div>
                      <div style="font-weight:500;">${isFav ? '⭐ ' : ''}${esc(label)}</div>
                      <div style="font-size:10px; color:#6b7280;">${esc(sub)}</div>
                    </div>
                    <button type="button" class="wp-add-item" data-pool-idx="${idx}" style="font-size:11px; padding:3px 8px; cursor:pointer; border:1px solid #0f766e; background:#f0fdfa; color:#0f766e; border-radius:3px; white-space:nowrap;">+ Add</button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;

      document.getElementById('wp-columns')?.addEventListener('change', (e) => {
        columns = parseInt(e.target.value, 10) || 3;
        render();
      });

      document.getElementById('wp-search')?.addEventListener('input', (e) => {
        pickerSearch = e.target.value;
        const selPos = e.target.selectionStart;
        render();
        const nextInput = document.getElementById('wp-search');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(selPos, selPos);
        }
      });

      document.getElementById('wp-cat')?.addEventListener('change', (e) => {
        pickerCategory = e.target.value;
        render();
      });

      container.querySelectorAll('.wp-mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          pickerMode = btn.dataset.mode;
          pickerCategory = 'all';
          render();
        });
      });

      container.querySelectorAll('.wp-color-pick').forEach(btn => {
        btn.addEventListener('click', () => {
          activeColor = btn.dataset.hex;
          render();
        });
      });

      container.querySelectorAll('.wp-add-item').forEach(btn => {
        btn.addEventListener('click', () => {
          if (items.length >= 24) {
            showToast('Maximum 24 buttons per widget panel.', 'warning');
            return;
          }
          const entry = pool[parseInt(btn.dataset.poolIdx, 10)];
          if (!entry) return;
          if (pickerMode === 'action') {
            items.push({
              type: 'action',
              id: entry.action_id,
              label: entry.label,
              category: entry.category || '',
              icon: getDefaultActionIcon(entry),
              badge: getActionDeltaBadge(entry),
              color: activeColor
            });
          } else {
            items.push({
              type: 'emotion',
              id: entry.name,
              label: entry.name,
              category: entry.category_id || '',
              icon: '💭',
              badge: 'Feeling',
              color: activeColor
            });
          }
          render();
        });
      });

      container.querySelectorAll('.wp-tile-label').forEach(inp => {
        inp.addEventListener('change', (e) => {
          const idx = parseInt(e.target.dataset.idx, 10);
          if (items[idx]) {
            items[idx].label = e.target.value.trim() || items[idx].label;
            render();
          }
        });
      });

      container.querySelectorAll('.wp-tile-color').forEach(sel => {
        sel.addEventListener('change', (e) => {
          const idx = parseInt(e.target.dataset.idx, 10);
          if (items[idx]) {
            items[idx].color = e.target.value;
            render();
          }
        });
      });

      container.querySelectorAll('.wp-move-up').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.idx, 10);
          if (idx > 0) {
            [items[idx - 1], items[idx]] = [items[idx], items[idx - 1]];
            render();
          }
        });
      });

      container.querySelectorAll('.wp-move-down').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.idx, 10);
          if (idx < items.length - 1) {
            [items[idx], items[idx + 1]] = [items[idx + 1], items[idx]];
            render();
          }
        });
      });

      container.querySelectorAll('.wp-remove').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.idx, 10);
          items.splice(idx, 1);
          render();
        });
      });

      document.getElementById('btn-save-widget-panel')?.addEventListener('click', async () => {
        try {
          showLoading();
          const saved = await playerApi.saveWidgetPanel({ columns, items });
          items = saved.items || items;
          columns = saved.columns || columns;
          hideLoading();
          showToast('Android Widget Panel saved! Tap ↻ on your phone widget to sync.', 'success');
        } catch (err) {
          hideLoading();
          showToast('Failed to save widget panel: ' + err.message, 'error');
        }
      });
    }

    render();
  } catch (err) {
    container.innerHTML = `<div style="padding:20px; color:#ef4444;">Failed to load Android Widget settings: ${err.message}</div>`;
  }
}
