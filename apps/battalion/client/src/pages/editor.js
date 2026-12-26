// ─── Battalion Data Editor ──────────────────────────────────────────

import { actions as actionsApi, tasks as tasksApi, habits as habitsApi, emotions as emotionsApi, auth as authApi, template as templateApi } from '../utils/api.js';
import { showToast, navigate, showLoading, hideLoading } from '../main.js';

let activeTab = 'actions';
let allActions = [];
let allTasks = [];
let allHabits = [];
let allEmotions = [];
let allStarterTasks = [];
let allStarterHabits = [];
let emotionCategories = [];
let filterCat = 'all';
let searchTerm = '';
let editingId = null;
let sortCol = null;
let sortDir = 'asc';
let editorIsOwner = false;
let actionsScope = 'master'; // 'master' | 'draft' | 'all'
let contextSwitchCallback = null;
let edEscHandler = null;

const STAT_COLS = ['energy_delta','stress_delta','money_delta','social_delta','health_delta','hygiene_delta','fun_delta','discipline_delta'];
const STAT_SHORT = ['⚡Eng','😰Str','💵Mon','🤝Soc','❤Hlt','🧼Hyg','🎮Fun','🎯Dis'];

export async function renderEditor(container, options = {}) {
  if (options.tab) activeTab = options.tab;
  if (options.actionsScope) actionsScope = options.actionsScope;
  if (typeof options.onContextSwitch === 'function') {
    contextSwitchCallback = options.onContextSwitch;
  }

  let authCheck = null;
  try {
    authCheck = await authApi.check();
  } catch (_) {}

  if (typeof options.isOwner === 'boolean') {
    editorIsOwner = options.isOwner;
  } else {
    editorIsOwner = Boolean(authCheck?.isOwner);
  }

  const usersList = editorIsOwner ? await authApi.getUsers().catch(() => []) : [];
  const ownerUsername = authCheck?.player?.username || 'wm';
  const ownerId = authCheck?.player?.id;
  const activeAccountId = authCheck?.actingPlayer?.id || ownerId;
  const isActing = Boolean(authCheck?.isActing);

  // Determine current selection in #ed-context-switcher
  let currentContextVal = '';
  if (activeTab === 'actions' && actionsScope !== 'master' && !isActing) {
    currentContextVal = `list:${actionsScope}`;
  } else if (isActing && activeAccountId) {
    currentContextVal = `user:${activeAccountId}`;
  }

  container.innerHTML = `
    <div style="max-width:1200px; margin:0 auto; padding:16px; font-family:system-ui,-apple-system,sans-serif;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px; gap:12px; flex-wrap:wrap;">
        <div>
          <h1 style="font-size:18px; font-weight:600; margin:0 0 6px 0;">📝 Data Editor</h1>
          ${editorIsOwner ? `
            <select id="ed-context-switcher" title="Switch Account, Template, or Action List" style="font-size:12px; padding:4px 8px; cursor:pointer; border:1px solid #a855f7; background:#faf5ff; color:#6b21a8; font-weight:600; border-radius:4px; max-width:260px;">
              <option value="" ${currentContextVal === '' ? 'selected' : ''}>👤 My Account (${ownerUsername})</option>
              ${usersList.length > 0 ? `
                <optgroup label="Accounts & Templates">
                  ${usersList.filter(u => u.id !== ownerId).map(u => `
                    <option value="user:${u.id}" ${currentContextVal === `user:${u.id}` ? 'selected' : ''}>
                      ${u.is_master_template ? '⚙️ [Template] ' : '👤 '}${u.username} (${u.role})
                    </option>
                  `).join('')}
                </optgroup>
              ` : ''}
              <optgroup label="Action Lists">
                <option value="list:master" ${currentContextVal === 'list:master' ? 'selected' : ''}>📋 Master Action List</option>
                <option value="list:draft" ${currentContextVal === 'list:draft' ? 'selected' : ''}>📝 Draft Action List</option>
                <option value="list:all" ${currentContextVal === 'list:all' ? 'selected' : ''}>📚 All Actions</option>
              </optgroup>
            </select>
          ` : ''}
        </div>
        <div>
          <button id="btn-back" style="font-size:12px; padding:3px 8px; cursor:pointer; border:1px solid #ddd; background:#fff; border-radius:2px;">← Back to Dashboard</button>
        </div>
      </div>

      <div style="display:flex; gap:8px; margin-bottom:10px; border-bottom:1px solid #eee; padding-bottom:8px; align-items:center; flex-wrap:wrap;">
        <input id="ed-search" type="text" placeholder="Search by name..." value="${searchTerm}" style="font-size:12px; padding:4px 6px; border:1px solid #ddd; width:190px; max-width:100%;" />
        <div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap;">
          <button class="ed-tab ${activeTab==='actions'?'ed-tab--active':''}" data-tab="actions">Actions (${allActions.length || '...'})</button>
          <button class="ed-tab ${activeTab==='tasks'?'ed-tab--active':''}" data-tab="tasks">Tasks</button>
          <button class="ed-tab ${activeTab==='habits'?'ed-tab--active':''}" data-tab="habits">Habits</button>
          <button class="ed-tab ${activeTab==='emotions'?'ed-tab--active':''}" data-tab="emotions">Emotions</button>
          ${editorIsOwner ? `
            <button class="ed-tab ${activeTab==='starter_tasks'?'ed-tab--active':''}" data-tab="starter_tasks" style="${activeTab==='starter_tasks'?'':'color:#6b21a8;border-color:#d8b4fe;'}">⚙️ Starter Quests</button>
            <button class="ed-tab ${activeTab==='starter_habits'?'ed-tab--active':''}" data-tab="starter_habits" style="${activeTab==='starter_habits'?'':'color:#6b21a8;border-color:#d8b4fe;'}">⚙️ Starter Habits</button>
          ` : ''}
        </div>
      </div>

      <div style="display:flex; gap:8px; margin-bottom:8px; align-items:center; flex-wrap:wrap;">
        ${activeTab === 'actions' && editorIsOwner ? `
          <select id="ed-scope-filter" style="font-size:12px; padding:3px 6px; border:1px solid #a855f7; background:#faf5ff; color:#6b21a8; font-weight:600; border-radius:2px;">
            <option value="master" ${actionsScope==='master'?'selected':''}>📋 Master List</option>
            <option value="draft" ${actionsScope==='draft'?'selected':''}>📝 Draft List</option>
            <option value="all" ${actionsScope==='all'?'selected':''}>All Actions</option>
          </select>
        ` : ''}
        <select id="ed-cat-filter" style="font-size:12px; padding:3px 4px; border:1px solid #ddd;">
          <option value="all">All categories</option>
        </select>
        <button id="btn-add-new" style="font-size:12px; padding:3px 8px; cursor:pointer; border:1px solid #4a4; background:#efe; border-radius:2px; color:#262;">+ Add New</button>
        <span id="ed-count" style="font-size:11px; opacity:0.5;"></span>
      </div>

      <div id="ed-form" style="display:none; border:1px solid #ddd; padding:8px; margin-bottom:8px; background:#fafafa;"></div>
      <div id="ed-table" style="overflow-x:auto;"></div>
      <div id="ed-edit-modal" style="display:none; position:fixed; inset:0; z-index:1000; background:rgba(15,23,42,0.45); align-items:center; justify-content:center; padding:16px;">
        <div id="ed-edit-panel" style="border:1px solid #cbd5e1; padding:12px 14px; background:#fafafa; border-radius:6px; box-shadow:0 12px 32px rgba(0,0,0,0.25); width:min(94vw, 680px); max-height:88vh; overflow-y:auto;"></div>
      </div>
    </div>

    <style>
      .ed-tab { font-size:12px; padding:4px 12px; cursor:pointer; border:1px solid #ddd; background:#fff; border-radius:2px 2px 0 0; border-bottom:none; }
      .ed-tab--active { background:#333; color:#fff; border-color:#333; }
      .ed-table { width:100%; border-collapse:collapse; font-size:11px; }
      .ed-table th { text-align:left; padding:3px 4px; border-bottom:2px solid #333; font-size:10px; text-transform:uppercase; letter-spacing:0.3px; white-space:nowrap; cursor:pointer; user-select:none; }
      .ed-table th:hover { background:#f0f0f0; }
      .ed-table th .sort-arrow { font-size:9px; margin-left:2px; opacity:0.3; }
      .ed-table th .sort-arrow.active { opacity:1; }
      .ed-table td { padding:3px 4px; border-bottom:1px solid #eee; white-space:nowrap; }
      .ed-table tr:hover { background:#f8f8f8; }
      .ed-name-cell { font-weight:500; cursor:pointer; color:#1d4ed8; }
      .ed-name-cell:hover { text-decoration:underline; color:#1e40af; }
      .ed-table input, .ed-table select { font-size:11px; padding:1px 3px; border:1px solid #ccc; width:100%; box-sizing:border-box; }
      .ed-table input[type=number] { width:45px; text-align:center; }
      .ed-btn { font-size:10px; padding:1px 5px; cursor:pointer; border:1px solid #ddd; background:#fff; border-radius:2px; }
      .ed-btn--del { color:#c00; }
      .ed-btn--save { color:#070; border-color:#4a4; }
    </style>
  `;

  document.getElementById('btn-back')?.addEventListener('click', () => navigate('#admin'));

  // Account / Template / Action List switcher (in-tab)
  document.getElementById('ed-context-switcher')?.addEventListener('change', async (e) => {
    const val = e.target.value;
    if (val.startsWith('list:')) {
      activeTab = 'actions';
      actionsScope = val.slice(5);
      editingId = null;
      filterCat = 'all';
      await renderEditor(container);
      return;
    }

    const userId = val.startsWith('user:') ? Number(val.slice(5)) : null;
    showLoading();
    try {
      await authApi.switchUser(userId);
      actionsScope = 'master';
      editingId = null;
      filterCat = 'all';
      if (typeof contextSwitchCallback === 'function') {
        await contextSwitchCallback();
      }
      await renderEditor(container);
      hideLoading();
      showToast(userId ? 'Switched editor account context' : 'Returned to your personal account', 'info');
    } catch (err) {
      hideLoading();
      showToast('Failed to switch context: ' + err.message, 'error');
    }
  });

  // Tab switching
  container.querySelectorAll('.ed-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      activeTab = tab.dataset.tab;
      editingId = null;
      filterCat = 'all';
      searchTerm = '';
      sortCol = null;
      sortDir = 'asc';
      renderEditor(container);
    });
  });

  // Column sort (delegated)
  document.getElementById('ed-table')?.addEventListener('click', (e) => {
    const th = e.target.closest('th[data-sort]');
    if (!th) return;
    const col = th.dataset.sort;
    if (sortCol === col) {
      sortDir = sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      sortCol = col;
      sortDir = 'asc';
    }
    renderTable();
  });

  // Search
  document.getElementById('ed-search')?.addEventListener('input', (e) => {
    searchTerm = e.target.value.toLowerCase();
    renderTable();
  });

  // Scope filter (Master vs Draft) for Owner
  document.getElementById('ed-scope-filter')?.addEventListener('change', async (e) => {
    actionsScope = e.target.value;
    filterCat = 'all';
    await loadData();
    populateCatFilter();
    renderTable();
  });

  // Category filter
  document.getElementById('ed-cat-filter')?.addEventListener('change', (e) => {
    filterCat = e.target.value;
    renderTable();
  });

  // Add new
  document.getElementById('btn-add-new')?.addEventListener('click', () => {
    editingId = null;
    showForm(null);
  });

  // Table click delegation (action buttons & clickable item names)
  document.getElementById('ed-table')?.addEventListener('click', async (e) => {
    const target = e.target.closest('.ed-btn, .ed-name-cell');
    if (!target) return;
    const id = target.dataset.id;
    const action = target.dataset.action;

    if (action === 'edit') {
      editingId = id;
      const item = getItemById(id);
      if (item) showForm(item);
    } else if (action === 'to-draft' || action === 'to-master') {
      const moveToDraft = action === 'to-draft';
      target.disabled = true;
      try {
        await actionsApi.setDraft(id, moveToDraft);
        showToast(moveToDraft ? 'Moved to Draft list' : 'Promoted to Master list', 'success');
        await loadData();
        populateCatFilter();
        renderTable();
      } catch (err) {
        showToast('Switch failed: ' + err.message, 'error');
        target.disabled = false;
      }
    } else if (action === 'delete') {
      if (!confirm(`Delete "${target.dataset.label || id}"?`)) return;
      try {
        if (activeTab === 'actions') await actionsApi.delete(id);
        else if (activeTab === 'tasks') await tasksApi.delete(id);
        else if (activeTab === 'habits') await habitsApi.delete(id);
        else if (activeTab === 'starter_tasks') {
          const nextTasks = allStarterTasks.filter(t => String(t.id) !== String(id));
          await templateApi.update({
            tasks: nextTasks,
            change_summary: `Removed starter quest "${target.dataset.label || id}" in Data Editor`
          });
        } else if (activeTab === 'starter_habits') {
          const nextHabits = allStarterHabits.filter(h => String(h.id) !== String(id));
          await templateApi.update({
            habits: nextHabits,
            change_summary: `Removed starter habit "${target.dataset.label || id}" in Data Editor`
          });
        } else if (activeTab === 'emotions') await emotionsApi.delete(id);
        showToast('Deleted', 'info');
        await loadData();
        populateCatFilter();
        renderTable();
      } catch (err) { showToast('Delete failed: ' + err.message, 'error'); }
    }
  });

  // Close edit modal on backdrop click or Escape
  document.getElementById('ed-edit-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'ed-edit-modal') closeForm();
  });
  if (edEscHandler) document.removeEventListener('keydown', edEscHandler);
  edEscHandler = (e) => {
    const modal = document.getElementById('ed-edit-modal');
    if (!modal) {
      document.removeEventListener('keydown', edEscHandler);
      edEscHandler = null;
      return;
    }
    if (e.key === 'Escape' && modal.style.display === 'flex') closeForm();
  };
  document.addEventListener('keydown', edEscHandler);

  await loadData();
  populateCatFilter();
  renderTable();
}

function getItemById(id) {
  if (activeTab === 'actions') return allActions.find(a => a.action_id === id);
  if (activeTab === 'tasks') return allTasks.find(t => String(t.id) === String(id));
  if (activeTab === 'habits') return allHabits.find(h => String(h.id) === String(id));
  if (activeTab === 'starter_tasks') return allStarterTasks.find(t => String(t.id) === String(id));
  if (activeTab === 'starter_habits') return allStarterHabits.find(h => String(h.id) === String(id));
  if (activeTab === 'emotions') return allEmotions.find(e => String(e.id) === String(id));
}

async function loadData() {
  try {
    const actionScopeArg = editorIsOwner ? actionsScope : undefined;
    const [a, t, h, emos, cats, tmpl] = await Promise.all([
      actionsApi.getAll(null, null, actionScopeArg),
      tasksApi.getAll(),
      habitsApi.getAll(),
      emotionsApi.getAll().catch(() => []),
      emotionsApi.getCategories().catch(() => []),
      editorIsOwner ? templateApi.get().catch(() => null) : Promise.resolve(null)
    ]);
    allActions = a || [];
    allTasks = t || [];
    allHabits = h || [];
    allEmotions = emos || [];
    emotionCategories = cats || [];
    if (tmpl && tmpl.template) {
      allStarterTasks = tmpl.template.tasks || [];
      allStarterHabits = tmpl.template.habits || [];
    }
  } catch (err) { showToast('Load failed: ' + err.message, 'error'); }
}

function populateCatFilter() {
  const sel = document.getElementById('ed-cat-filter');
  if (!sel) return;
  let cats = [];
  if (activeTab === 'actions') cats = [...new Set(allActions.map(a => a.category))].sort();
  else if (activeTab === 'tasks') cats = [...new Set(allTasks.map(t => t.category))].sort();
  else if (activeTab === 'habits') cats = [...new Set(allHabits.map(h => h.category))].sort();
  else if (activeTab === 'starter_tasks') cats = [...new Set(allStarterTasks.map(t => t.category))].sort();
  else if (activeTab === 'starter_habits') cats = [...new Set(allStarterHabits.map(h => h.category))].sort();
  else cats = [...new Set(emotionCategories.map(c => c.category_id))].sort();
  sel.innerHTML = `<option value="all">All categories</option>` + cats.map(c => `<option value="${c}" ${filterCat===c?'selected':''}>${c.replace(/_/g,' ')}</option>`).join('');
}

function filterItems(items, nameKey) {
  let filtered = items;
  if (filterCat !== 'all') {
    if (activeTab === 'emotions') {
      filtered = filtered.filter(i => i.category_id === filterCat);
    } else {
      filtered = filtered.filter(i => i.category === filterCat);
    }
  }
  if (searchTerm) filtered = filtered.filter(i => (i[nameKey]||'').toLowerCase().includes(searchTerm));
  return filtered;
}

function sortItems(items) {
  if (!sortCol) return items;
  const sorted = [...items].sort((a, b) => {
    let va = a[sortCol], vb = b[sortCol];
    // Handle nulls
    if (va == null) va = '';
    if (vb == null) vb = '';
    // Number comparison
    if (typeof va === 'number' && typeof vb === 'number') return va - vb;
    // Try numeric parse
    const na = Number(va), nb = Number(vb);
    if (!isNaN(na) && !isNaN(nb)) return na - nb;
    // String comparison
    return String(va).localeCompare(String(vb), undefined, { sensitivity: 'base' });
  });
  if (sortDir === 'desc') sorted.reverse();
  return sorted;
}

function sortHeader(label, col) {
  const isActive = sortCol === col;
  const arrow = isActive ? (sortDir === 'asc' ? '▲' : '▼') : '▲';
  return `<th data-sort="${col}">${label} <span class="sort-arrow ${isActive?'active':''}">${arrow}</span></th>`;
}

function renderTable() {
  const el = document.getElementById('ed-table');
  const countEl = document.getElementById('ed-count');
  if (!el) return;

  if (activeTab === 'actions') renderActionsTable(el, countEl);
  else if (activeTab === 'tasks') renderTasksTable(el, countEl, allTasks);
  else if (activeTab === 'starter_tasks') renderTasksTable(el, countEl, allStarterTasks);
  else if (activeTab === 'habits') renderHabitsTable(el, countEl, allHabits);
  else if (activeTab === 'starter_habits') renderHabitsTable(el, countEl, allStarterHabits);
  else renderEmotionsTable(el, countEl);

  // Update tab counts
  document.querySelectorAll('.ed-tab').forEach(t => {
    if (t.dataset.tab === 'actions') t.textContent = `Actions (${allActions.length})`;
    if (t.dataset.tab === 'tasks') t.textContent = `Tasks (${allTasks.length})`;
    if (t.dataset.tab === 'habits') t.textContent = `Habits (${allHabits.length})`;
    if (t.dataset.tab === 'emotions') t.textContent = `Emotions (${allEmotions.length})`;
    if (t.dataset.tab === 'starter_tasks') t.textContent = `⚙️ Starter Quests (${allStarterTasks.length})`;
    if (t.dataset.tab === 'starter_habits') t.textContent = `⚙️ Starter Habits (${allStarterHabits.length})`;
  });
}

function renderEmotionsTable(el, countEl) {
  const items = sortItems(filterItems(allEmotions, 'name'));
  if (countEl) countEl.textContent = `${items.length} / ${allEmotions.length}`;
  el.innerHTML = `<table class="ed-table">
    <tr>${sortHeader('Name','name')}${sortHeader('Category','category_id')}${sortHeader('Tier','tier')}${sortHeader('Intensity','intensity_note')}${sortHeader('Description','brief_description')}<th></th></tr>
    ${items.map(e => `<tr>
      <td class="ed-name-cell" data-action="edit" data-id="${e.id}" title="Click to edit">${e.name}</td>
      <td>${(e.category_id || '').replace(/_/g,' ')}</td>
      <td style="text-align:center;">${e.tier||3}</td>
      <td>${e.intensity_note||'moderate'}</td>
      <td style="max-width:300px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${e.brief_description || ''}">${e.brief_description || ''}</td>
      <td style="white-space:nowrap;">
        <button class="ed-btn" data-action="edit" data-id="${e.id}">✏️</button>
        <button class="ed-btn ed-btn--del" data-action="delete" data-id="${e.id}" data-label="${e.name}">🗑️</button>
      </td>
    </tr>`).join('')}
  </table>`;
}

function renderActionsTable(el, countEl) {
  const items = sortItems(filterItems(allActions, 'label'));
  if (countEl) countEl.textContent = `${items.length} / ${allActions.length}`;
  
  const getNet = (a) => {
    const net = (a.energy_delta||0) - (a.stress_delta||0) + (a.social_delta||0) + (a.health_delta||0) + (a.hygiene_delta||0) + (a.fun_delta||0) + (a.discipline_delta||0);
    if (net > 0) return { label: 'POS', color: '#070', bg: '#e8f5e8' };
    if (net < 0) return { label: 'NEG', color: '#c00', bg: '#fde8e8' };
    return { label: 'NEU', color: '#888', bg: '#f5f5f5' };
  };
  
  el.innerHTML = `<table class="ed-table">
    <tr>${sortHeader('Label','label')}${sortHeader('Category','category')}${editorIsOwner ? sortHeader('List','is_draft') : ''}<th data-sort="_net">±Net</th>${STAT_COLS.map((c,i)=>sortHeader(STAT_SHORT[i],c)).join('')}${sortHeader('Min','time_minutes')}<th></th></tr>
    ${items.map(a => {
      const net = getNet(a);
      const isPersonal = a.user_id != null;
      const listBadge = isPersonal
        ? '<span style="padding:1px 5px;border-radius:3px;font-size:10px;background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0;">Personal</span>'
        : (a.is_draft
          ? '<span style="padding:1px 5px;border-radius:3px;font-size:10px;background:#fef3c7;color:#92400e;border:1px solid #fde68a;">Draft</span>'
          : '<span style="padding:1px 5px;border-radius:3px;font-size:10px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;">Master</span>');
      const switchBtn = editorIsOwner && !isPersonal
        ? (a.is_draft
          ? `<button class="ed-btn" data-action="to-master" data-id="${a.action_id}" title="Move to Master list" style="color:#1d4ed8;border-color:#93c5fd;">→ Master</button>`
          : `<button class="ed-btn" data-action="to-draft" data-id="${a.action_id}" title="Move to Draft list" style="color:#92400e;border-color:#fcd34d;">→ Draft</button>`)
        : '';
      return `<tr>
      <td class="ed-name-cell" data-action="edit" data-id="${a.action_id}" title="Click to edit">${a.label}</td>
      <td>${a.category.replace(/_/g,' ')}</td>
      ${editorIsOwner ? `<td style="text-align:center;">${listBadge}</td>` : ''}
      <td style="text-align:center;font-weight:700;color:${net.color};background:${net.bg};font-size:10px;letter-spacing:0.5px;">${net.label}</td>
      ${STAT_COLS.map(c => `<td style="text-align:center;${a[c]>0?'color:#070':a[c]<0?'color:#c00':'opacity:0.3'}">${a[c]||0}</td>`).join('')}
      <td style="text-align:center;">${a.time_minutes||5}</td>
      <td style="white-space:nowrap;">
        ${switchBtn}
        <button class="ed-btn" data-action="edit" data-id="${a.action_id}">✏️</button>
        <button class="ed-btn ed-btn--del" data-action="delete" data-id="${a.action_id}" data-label="${a.label}">🗑️</button>
      </td>
    </tr>`;
    }).join('')}
  </table>`;
}

function renderTasksTable(el, countEl, sourceList = allTasks) {
  const items = sortItems(filterItems(sourceList, 'name'));
  if (countEl) countEl.textContent = `${items.length} / ${sourceList.length}`;
  el.innerHTML = `<table class="ed-table">
    <tr>${sortHeader('Name','name')}${sortHeader('Category','category')}${sortHeader('Difficulty','difficulty')}${sortHeader('Recurrence','recurrence')}${sortHeader('XP','xp_reward')}${sortHeader('Gold','gold_reward')}${sortHeader('HP Pen','hp_penalty')}<th></th></tr>
    ${items.map(t => `<tr>
      <td class="ed-name-cell" data-action="edit" data-id="${t.id}" title="Click to edit">${t.name}</td>
      <td>${t.category||''}</td>
      <td>${t.difficulty||''}</td>
      <td>${t.recurrence||''}</td>
      <td style="text-align:center;">${t.xp_reward||0}</td>
      <td style="text-align:center;">${t.gold_reward||0}</td>
      <td style="text-align:center;">${t.hp_penalty||0}</td>
      <td style="white-space:nowrap;">
        <button class="ed-btn" data-action="edit" data-id="${t.id}">✏️</button>
        <button class="ed-btn ed-btn--del" data-action="delete" data-id="${t.id}" data-label="${t.name}">🗑️</button>
      </td>
    </tr>`).join('')}
  </table>`;
}

function renderHabitsTable(el, countEl, sourceList = allHabits) {
  const items = sortItems(filterItems(sourceList, 'name'));
  if (countEl) countEl.textContent = `${items.length} / ${sourceList.length}`;
  el.innerHTML = `<table class="ed-table">
    <tr>${sortHeader('Name','name')}${sortHeader('Type','type')}${sortHeader('Category','category')}${sortHeader('Icon','icon')}${sortHeader('XP','xp_reward')}${sortHeader('Gold','gold_reward')}<th></th></tr>
    ${items.map(h => `<tr>
      <td class="ed-name-cell" data-action="edit" data-id="${h.id}" title="Click to edit">${h.name}</td>
      <td>${h.type||''}</td>
      <td>${h.category||''}</td>
      <td>${h.icon||''}</td>
      <td style="text-align:center;">${h.xp_reward||0}</td>
      <td style="text-align:center;">${h.gold_reward||0}</td>
      <td style="white-space:nowrap;">
        <button class="ed-btn" data-action="edit" data-id="${h.id}">✏️</button>
        <button class="ed-btn ed-btn--del" data-action="delete" data-id="${h.id}" data-label="${h.name}">🗑️</button>
      </td>
    </tr>`).join('')}
  </table>`;
}

const EDITOR_PRESETS_COMMON = [
  { key: 'terrible', label: 'Terrible', color: '#dc2626', bg: '#fef2f2' },
  { key: 'not_great', label: 'Not Great', color: '#ea580c', bg: '#fff7ed' },
  { key: 'meh', label: 'Meh', color: '#ca8a04', bg: '#fefce8' },
  { key: 'neutral', label: 'Neutral', color: '#4b5563', bg: '#f3f4f6' },
  { key: 'decent', label: 'Decent', color: '#0284c7', bg: '#f0f9ff' },
  { key: 'good', label: 'Good', color: '#16a34a', bg: '#f0fdf4' },
  { key: 'great', label: 'Great', color: '#7c3aed', bg: '#f5f3ff' },
];

const EDITOR_FORM_PRESETS = {
  actions: {
    terrible:  { time_minutes: 30, energy_delta: -12, stress_delta: 14, money_delta: -5, social_delta: -4, health_delta: -8, hygiene_delta: -3, fun_delta: -6, discipline_delta: -10 },
    not_great: { time_minutes: 20, energy_delta: -6,  stress_delta: 7,  money_delta: -2, social_delta: -2, health_delta: -4, hygiene_delta: 0,  fun_delta: -2, discipline_delta: -5 },
    meh:       { time_minutes: 15, energy_delta: -2,  stress_delta: 3,  money_delta: 0,  social_delta: 0,  health_delta: -1, hygiene_delta: 0,  fun_delta: 1,  discipline_delta: -2 },
    neutral:   { time_minutes: 10, energy_delta: 0,   stress_delta: 0,  money_delta: 0,  social_delta: 0,  health_delta: 0,  hygiene_delta: 0,  fun_delta: 0,  discipline_delta: 0 },
    decent:    { time_minutes: 15, energy_delta: 3,   stress_delta: -2, money_delta: 0,  social_delta: 2,  health_delta: 2,  hygiene_delta: 1,  fun_delta: 3,  discipline_delta: 3 },
    good:      { time_minutes: 25, energy_delta: 6,   stress_delta: -5, money_delta: 0,  social_delta: 3,  health_delta: 5,  hygiene_delta: 2,  fun_delta: 4,  discipline_delta: 6 },
    great:     { time_minutes: 45, energy_delta: 10,  stress_delta: -9, money_delta: 5,  social_delta: 5,  health_delta: 8,  hygiene_delta: 3,  fun_delta: 7,  discipline_delta: 10 },
  },
  tasks: {
    terrible:  { difficulty: 'easy',   xp_reward: 5,   gold_reward: 0,  hp_penalty: 15 },
    not_great: { difficulty: 'easy',   xp_reward: 10,  gold_reward: 3,  hp_penalty: 10 },
    meh:       { difficulty: 'easy',   xp_reward: 15,  gold_reward: 5,  hp_penalty: 5 },
    neutral:   { difficulty: 'medium', xp_reward: 25,  gold_reward: 10, hp_penalty: 5 },
    decent:    { difficulty: 'medium', xp_reward: 35,  gold_reward: 15, hp_penalty: 4 },
    good:      { difficulty: 'hard',   xp_reward: 50,  gold_reward: 25, hp_penalty: 3 },
    great:     { difficulty: 'epic',   xp_reward: 100, gold_reward: 50, hp_penalty: 2 },
  },
  habits: {
    terrible:  { type: 'negative', xp_reward: -20, gold_reward: -10 },
    not_great: { type: 'negative', xp_reward: -10, gold_reward: -5 },
    meh:       { type: 'negative', xp_reward: -5,  gold_reward: -2 },
    neutral:   { type: 'positive', xp_reward: 5,   gold_reward: 2 },
    decent:    { type: 'positive', xp_reward: 10,  gold_reward: 4 },
    good:      { type: 'positive', xp_reward: 15,  gold_reward: 5 },
    great:     { type: 'positive', xp_reward: 25,  gold_reward: 10 },
  },
  emotions: {
    terrible:  { tier: 1, intensity_note: 'severe / low' },
    not_great: { tier: 2, intensity_note: 'low' },
    meh:       { tier: 2, intensity_note: 'mild' },
    neutral:   { tier: 3, intensity_note: 'moderate' },
    decent:    { tier: 3, intensity_note: 'steady' },
    good:      { tier: 4, intensity_note: 'strong' },
    great:     { tier: 5, intensity_note: 'intense / peak' },
  },
};

function getPresetGroup(tab) {
  if (tab === 'starter_tasks') return 'tasks';
  if (tab === 'starter_habits') return 'habits';
  return EDITOR_FORM_PRESETS[tab] ? tab : null;
}

function renderPresetBar(tab) {
  if (!getPresetGroup(tab)) return '';
  return `
    <div id="ed-preset-bar" style="display:flex; flex-wrap:wrap; align-items:center; gap:5px; margin-bottom:8px; padding:5px 8px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:4px; font-size:11px;">
      <span style="font-weight:700; color:#475569; margin-right:2px;">Template:</span>
      ${EDITOR_PRESETS_COMMON.map(p => `
        <button type="button" class="ed-preset-btn" data-preset="${p.key}" style="padding:2px 8px; border:1px solid ${p.color}; background:${p.bg}; color:${p.color}; border-radius:3px; cursor:pointer; font-weight:600; font-size:11px;">
          ${p.label}
        </button>
      `).join('')}
      <span style="color:#64748b; font-size:10px; margin-left:4px;">(fills numbers; still editable)</span>
    </div>
  `;
}

function applyEditorPreset(tab, presetKey) {
  const group = getPresetGroup(tab);
  const preset = group && EDITOR_FORM_PRESETS[group]?.[presetKey];
  if (!preset) return;

  const setVal = (id, val) => {
    const inp = document.getElementById(id);
    if (inp && val !== undefined) inp.value = val;
  };

  if (group === 'actions') {
    setVal('f-time', preset.time_minutes);
    STAT_COLS.forEach(c => setVal(`f-${c}`, preset[c]));
  } else if (group === 'tasks') {
    setVal('f-difficulty', preset.difficulty);
    setVal('f-xp', preset.xp_reward);
    setVal('f-gold', preset.gold_reward);
    setVal('f-hp', preset.hp_penalty);
  } else if (group === 'habits') {
    setVal('f-type', preset.type);
    setVal('f-xp', preset.xp_reward);
    setVal('f-gold', preset.gold_reward);
  } else if (group === 'emotions') {
    setVal('f-tier', preset.tier);
    setVal('f-intensity', preset.intensity_note);
  }

  document.querySelectorAll('#ed-preset-bar .ed-preset-btn').forEach(btn => {
    const p = EDITOR_PRESETS_COMMON.find(x => x.key === btn.dataset.preset);
    const active = btn.dataset.preset === presetKey;
    if (p) {
      btn.style.background = active ? p.color : p.bg;
      btn.style.color = active ? '#fff' : p.color;
    }
  });
}

function closeForm() {
  const inlineForm = document.getElementById('ed-form');
  if (inlineForm) {
    inlineForm.style.display = 'none';
    inlineForm.innerHTML = '';
  }
  const modal = document.getElementById('ed-edit-modal');
  const panel = document.getElementById('ed-edit-panel');
  if (modal) modal.style.display = 'none';
  if (panel) panel.innerHTML = '';
  editingId = null;
}

function showForm(item) {
  const isNew = !item;
  const activeEditingId = isNew ? null : editingId;
  closeForm();
  editingId = activeEditingId;

  const modal = document.getElementById('ed-edit-modal');
  const el = isNew
    ? document.getElementById('ed-form')
    : document.getElementById('ed-edit-panel');
  if (!el) return;

  if (isNew) {
    el.style.display = 'block';
  } else if (modal) {
    modal.style.display = 'flex';
  }

  const tabLabelMap = {
    actions: 'Action',
    tasks: 'Task',
    habits: 'Habit',
    emotions: 'Emotion',
    starter_tasks: 'Starter Quest',
    starter_habits: 'Starter Habit'
  };
  const title = isNew ? `Add New ${tabLabelMap[activeTab] || 'Item'}` : `Edit ${tabLabelMap[activeTab] || 'Item'}: ${item.label||item.name}`;
  const presetBarHtml = renderPresetBar(activeTab);

  if (activeTab === 'actions') {
    const cats = [...new Set(allActions.map(a=>a.category))].sort();
    el.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <strong style="font-size:13px;">${title}</strong>
        <button id="form-close" class="ed-btn">✕ Cancel</button>
      </div>
      ${presetBarHtml}
      <div style="display:flex; flex-wrap:wrap; gap:6px; font-size:12px;">
        <label>Label<br/><input id="f-label" value="${item?.label||''}" style="width:180px;padding:2px 4px;border:1px solid #ccc;" /></label>
        <label>Category<br/>
          <select id="f-category" style="padding:2px 4px;border:1px solid #ccc;">
            ${cats.map(c=>`<option value="${c}" ${item?.category===c?'selected':''}>${c.replace(/_/g,' ')}</option>`).join('')}
            <option value="__new">+ New category</option>
          </select>
        </label>
        <label>Time (min)<br/><input id="f-time" type="number" value="${item?.time_minutes||5}" style="width:50px;padding:2px 4px;border:1px solid #ccc;" /></label>
        ${editorIsOwner ? `
          <label style="display:flex;align-items:center;gap:4px;margin-top:14px;">
            <input id="f-is-draft" type="checkbox" ${isNew ? (actionsScope === 'draft' ? 'checked' : '') : (item?.is_draft ? 'checked' : '')} />
            Draft list
          </label>
        ` : ''}
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:6px; font-size:11px;">
        ${STAT_COLS.map((c,i) => `<label>${STAT_SHORT[i]}<br/><input id="f-${c}" type="number" value="${item?.[c]||0}" style="width:45px;padding:2px;border:1px solid #ccc;text-align:center;" /></label>`).join('')}
      </div>
      <div style="margin-top:8px;">
        <button id="form-save" class="ed-btn ed-btn--save" style="padding:3px 12px;">💾 ${isNew?'Create':'Save'}</button>
      </div>
    `;
  } else if (activeTab === 'tasks' || activeTab === 'starter_tasks') {
    const defaultCats = ['discipline', 'vitality', 'social', 'intellect', 'creativity', 'finance'];
    const sourceCats = (activeTab === 'starter_tasks' ? allStarterTasks : allTasks).map(t => t.category);
    const cats = [...new Set([...defaultCats, ...sourceCats])].filter(Boolean).sort();
    el.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <strong style="font-size:13px;">${title}</strong>
        <button id="form-close" class="ed-btn">✕ Cancel</button>
      </div>
      ${presetBarHtml}
      <div style="display:flex; flex-wrap:wrap; gap:6px; font-size:12px;">
        <label>Name<br/><input id="f-name" value="${item?.name||''}" style="width:180px;padding:2px 4px;border:1px solid #ccc;" /></label>
        <label>Category<br/>
          <select id="f-category" style="padding:2px 4px;border:1px solid #ccc;">
            ${cats.map(c=>`<option value="${c}" ${item?.category===c?'selected':''}>${c}</option>`).join('')}
          </select>
        </label>
        <label>Difficulty<br/>
          <select id="f-difficulty" style="padding:2px 4px;border:1px solid #ccc;">
            ${['easy','medium','hard','epic'].map(d=>`<option value="${d}" ${item?.difficulty===d?'selected':''}>${d}</option>`).join('')}
          </select>
        </label>
        <label>Recurrence<br/>
          <select id="f-recurrence" style="padding:2px 4px;border:1px solid #ccc;">
            ${['daily','weekly','monthly','one-time'].map(r=>`<option value="${r}" ${item?.recurrence===r?'selected':''}>${r}</option>`).join('')}
          </select>
        </label>
        <label>XP<br/><input id="f-xp" type="number" value="${item?.xp_reward||25}" style="width:50px;padding:2px 4px;border:1px solid #ccc;" /></label>
        <label>Gold<br/><input id="f-gold" type="number" value="${item?.gold_reward||10}" style="width:50px;padding:2px 4px;border:1px solid #ccc;" /></label>
        <label>HP Pen<br/><input id="f-hp" type="number" value="${item?.hp_penalty||5}" style="width:50px;padding:2px 4px;border:1px solid #ccc;" /></label>
      </div>
      <label style="display:block;margin-top:6px;font-size:12px;">Description<br/><input id="f-desc" value="${item?.description||''}" style="width:100%;max-width:400px;padding:2px 4px;border:1px solid #ccc;" /></label>
      <div style="margin-top:8px;">
        <button id="form-save" class="ed-btn ed-btn--save" style="padding:3px 12px;">💾 ${isNew?'Create':'Save'}</button>
      </div>
    `;
  } else if (activeTab === 'habits' || activeTab === 'starter_habits') {
    const defaultCats = ['discipline', 'vitality', 'social', 'intellect', 'creativity', 'finance'];
    const sourceCats = (activeTab === 'starter_habits' ? allStarterHabits : allHabits).map(h => h.category);
    const cats = [...new Set([...defaultCats, ...sourceCats])].filter(Boolean).sort();
    el.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <strong style="font-size:13px;">${title}</strong>
        <button id="form-close" class="ed-btn">✕ Cancel</button>
      </div>
      ${presetBarHtml}
      <div style="display:flex; flex-wrap:wrap; gap:6px; font-size:12px;">
        <label>Name<br/><input id="f-name" value="${item?.name||''}" style="width:180px;padding:2px 4px;border:1px solid #ccc;" /></label>
        <label>Type<br/>
          <select id="f-type" style="padding:2px 4px;border:1px solid #ccc;">
            ${['positive','negative'].map(t=>`<option value="${t}" ${item?.type===t?'selected':''}>${t}</option>`).join('')}
          </select>
        </label>
        <label>Category<br/>
          <select id="f-category" style="padding:2px 4px;border:1px solid #ccc;">
            ${cats.map(c=>`<option value="${c}" ${item?.category===c?'selected':''}>${c}</option>`).join('')}
          </select>
        </label>
        <label>Icon<br/><input id="f-icon" value="${item?.icon||'⭐'}" style="width:40px;padding:2px 4px;border:1px solid #ccc;" /></label>
        <label>XP<br/><input id="f-xp" type="number" value="${item?.xp_reward||15}" style="width:50px;padding:2px 4px;border:1px solid #ccc;" /></label>
        <label>Gold<br/><input id="f-gold" type="number" value="${item?.gold_reward||5}" style="width:50px;padding:2px 4px;border:1px solid #ccc;" /></label>
      </div>
      <div style="margin-top:8px;">
        <button id="form-save" class="ed-btn ed-btn--save" style="padding:3px 12px;">💾 ${isNew?'Create':'Save'}</button>
      </div>
    `;
  } else {
    const cats = emotionCategories.map(c => c.category_id).sort();
    el.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <strong style="font-size:13px;">${title}</strong>
        <button id="form-close" class="ed-btn">✕ Cancel</button>
      </div>
      ${presetBarHtml}
      <div style="display:flex; flex-wrap:wrap; gap:6px; font-size:12px;">
        <label>Name<br/><input id="f-name" value="${item?.name||''}" style="width:180px;padding:2px 4px;border:1px solid #ccc;" /></label>
        <label>Category<br/>
          <select id="f-category" style="padding:2px 4px;border:1px solid #ccc;">
            ${cats.map(c=>`<option value="${c}" ${item?.category_id===c?'selected':''}>${c.replace(/_/g,' ')}</option>`).join('')}
          </select>
        </label>
        <label>Tier (1-5)<br/><input id="f-tier" type="number" min="1" max="5" value="${item?.tier||3}" style="width:50px;padding:2px 4px;border:1px solid #ccc;" /></label>
        <label>Intensity Note<br/><input id="f-intensity" value="${item?.intensity_note||'moderate'}" style="width:100px;padding:2px 4px;border:1px solid #ccc;" /></label>
      </div>
      <div style="margin-top:6px; font-size:12px; display:flex; flex-direction:column; gap:4px;">
        <label style="display:block;">Brief Description<br/>
          <input id="f-brief-desc" value="${item?.brief_description||''}" style="width:100%;max-width:500px;padding:2px 4px;border:1px solid #ccc;" />
        </label>
        <label style="display:block;">Extended Description<br/>
          <textarea id="f-extended-desc" style="width:100%;max-width:500px;height:40px;padding:2px 4px;border:1px solid #ccc;">${item?.extended_description||''}</textarea>
        </label>
        <label style="display:block;">Related Emotions (comma-separated names)<br/>
          <input id="f-related" value="${Array.isArray(item?.related_emotions) ? item.related_emotions.join(', ') : (typeof item?.related_emotions === 'string' ? JSON.parse(item.related_emotions || '[]').join(', ') : '')}" style="width:100%;max-width:500px;padding:2px 4px;border:1px solid #ccc;" />
        </label>
      </div>
      <div style="margin-top:8px;">
        <button id="form-save" class="ed-btn ed-btn--save" style="padding:3px 12px;">💾 ${isNew?'Create':'Save'}</button>
      </div>
    `;
  }

  document.getElementById('ed-preset-bar')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.ed-preset-btn');
    if (btn?.dataset.preset) applyEditorPreset(activeTab, btn.dataset.preset);
  });

  document.getElementById('form-close')?.addEventListener('click', closeForm);
  document.getElementById(activeTab === 'actions' ? 'f-label' : 'f-name')?.focus();

  document.getElementById('f-category')?.addEventListener('change', (e) => {
    if (e.target.value === '__new') {
      const name = prompt('New category name:');
      if (name) {
        const opt = document.createElement('option');
        opt.value = name.toLowerCase().replace(/\s+/g,'_');
        opt.textContent = name;
        opt.selected = true;
        e.target.insertBefore(opt, e.target.lastElementChild);
      } else { e.target.value = allActions[0]?.category || ''; }
    }
  });

  document.getElementById('form-save')?.addEventListener('click', async () => {
    try {
      if (activeTab === 'actions') {
        const data = {
          label: document.getElementById('f-label').value.trim(),
          category: document.getElementById('f-category').value,
          time_minutes: parseInt(document.getElementById('f-time').value) || 5,
        };
        if (!data.label) return showToast('Label is required', 'error');
        if (editorIsOwner) {
          data.is_draft = Boolean(document.getElementById('f-is-draft')?.checked);
          if (isNew) data.is_global = true;
        }
        STAT_COLS.forEach(c => { data[c] = parseInt(document.getElementById(`f-${c}`).value) || 0; });
        if (isNew) await actionsApi.create(data);
        else await actionsApi.update(editingId, data);
      } else if (activeTab === 'tasks' || activeTab === 'starter_tasks') {
        const data = {
          name: document.getElementById('f-name').value.trim(),
          description: document.getElementById('f-desc').value.trim(),
          category: document.getElementById('f-category').value,
          difficulty: document.getElementById('f-difficulty').value,
          recurrence: document.getElementById('f-recurrence').value,
          xp_reward: parseInt(document.getElementById('f-xp').value) || 0,
          gold_reward: parseInt(document.getElementById('f-gold').value) || 0,
          hp_penalty: parseInt(document.getElementById('f-hp').value) || 0,
        };
        if (!data.name) return showToast('Name is required', 'error');
        if (activeTab === 'starter_tasks') {
          const nextTasks = isNew
            ? [...allStarterTasks, { ...data, is_active: 1 }]
            : allStarterTasks.map(t => String(t.id) === String(editingId) ? { ...t, ...data } : t);
          await templateApi.update({
            tasks: nextTasks,
            change_summary: `${isNew ? 'Added' : 'Updated'} starter quest "${data.name}" in Data Editor`
          });
        } else {
          if (isNew) await tasksApi.create(data);
          else await tasksApi.update(editingId, data);
        }
      } else if (activeTab === 'habits' || activeTab === 'starter_habits') {
        const data = {
          name: document.getElementById('f-name').value.trim(),
          type: document.getElementById('f-type').value,
          category: document.getElementById('f-category').value,
          icon: document.getElementById('f-icon').value,
          xp_reward: parseInt(document.getElementById('f-xp').value) || 0,
          gold_reward: parseInt(document.getElementById('f-gold').value) || 0,
        };
        if (!data.name) return showToast('Name is required', 'error');
        if (activeTab === 'starter_habits') {
          const nextHabits = isNew
            ? [...allStarterHabits, { ...data, is_active: 1 }]
            : allStarterHabits.map(h => String(h.id) === String(editingId) ? { ...h, ...data } : h);
          await templateApi.update({
            habits: nextHabits,
            change_summary: `${isNew ? 'Added' : 'Updated'} starter habit "${data.name}" in Data Editor`
          });
        } else {
          if (isNew) await habitsApi.create(data);
          else await habitsApi.update(editingId, data);
        }
      } else {
        const relatedStr = document.getElementById('f-related').value.trim();
        const relatedArray = relatedStr ? relatedStr.split(',').map(s => s.trim()).filter(Boolean) : [];
        const data = {
          name: document.getElementById('f-name').value.trim(),
          category_id: document.getElementById('f-category').value,
          tier: parseInt(document.getElementById('f-tier').value) || 3,
          intensity_note: document.getElementById('f-intensity').value.trim(),
          brief_description: document.getElementById('f-brief-desc').value.trim(),
          extended_description: document.getElementById('f-extended-desc').value.trim(),
          related_emotions: relatedArray
        };
        if (!data.name) return showToast('Name is required', 'error');
        if (isNew) await emotionsApi.create(data);
        else await emotionsApi.update(editingId, data);
      }
      showToast(isNew ? 'Created!' : 'Saved!', 'success');
      closeForm();
      await loadData();
      populateCatFilter();
      renderTable();
    } catch (err) { showToast('Save failed: ' + err.message, 'error'); }
  });
}
