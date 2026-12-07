const elements = {
  // Tabs & Views
  tabBtnQueue: document.getElementById('tab-btn-queue'),
  tabBtnHistory: document.getElementById('tab-btn-history'),
  tabBtnRules: document.getElementById('tab-btn-rules'),
  viewQueue: document.getElementById('view-queue'),
  viewHistory: document.getElementById('view-history'),
  viewRules: document.getElementById('view-rules'),
  queueBadge: document.getElementById('queue-badge'),
  historyBadge: document.getElementById('history-badge'),
  rulesBadge: document.getElementById('rules-badge'),

  // Queue View
  input: document.getElementById('url-input'),
  add: document.getElementById('add-urls'),
  notice: document.getElementById('notice'),
  summary: document.getElementById('queue-summary'),
  list: document.getElementById('queue-list'),
  downloadAll: document.getElementById('download-all'),
  downloadSelected: document.getElementById('download-selected'),
  selectAll: document.getElementById('select-all'),
  clear: document.getElementById('clear-queue'),
  template: document.getElementById('queue-item-template'),

  // History View
  historySummary: document.getElementById('history-summary'),
  historySearch: document.getElementById('history-search'),
  historySearchClear: document.getElementById('history-search-clear'),
  historyDomainFilter: document.getElementById('history-domain-filter'),
  historyPageSize: document.getElementById('history-page-size'),
  historySelectAll: document.getElementById('history-select-all'),
  historySelectAllText: document.getElementById('history-select-all-text'),
  historyPaginationTop: document.getElementById('history-pagination-top'),
  historyPrevTop: document.getElementById('history-prev-top'),
  historyNextTop: document.getElementById('history-next-top'),
  historyPageInfoTop: document.getElementById('history-page-info-top'),
  historyPaginationBottom: document.getElementById('history-pagination-bottom'),
  historyPrevBottom: document.getElementById('history-prev-bottom'),
  historyNextBottom: document.getElementById('history-next-bottom'),
  historyPageInfoBottom: document.getElementById('history-page-info-bottom'),
  historyNotice: document.getElementById('history-notice'),
  historyList: document.getElementById('history-list'),
  historyRequeueSelected: document.getElementById('history-requeue-selected'),
  historyDeleteSelected: document.getElementById('history-delete-selected'),
  historyExportCsv: document.getElementById('history-export-csv'),
  historyExportJson: document.getElementById('history-export-json'),
  historyClearAll: document.getElementById('history-clear-all'),
  historyTemplate: document.getElementById('history-item-template'),

  // Rules View
  ruleNameInput: document.getElementById('rule-name-input'),
  ruleDomainInput: document.getElementById('rule-domain-input'),
  ruleSearchInput: document.getElementById('rule-search-input'),
  ruleReplaceInput: document.getElementById('rule-replace-input'),
  ruleRegexInput: document.getElementById('rule-regex-input'),
  ruleDecodeInput: document.getElementById('rule-decode-input'),
  ruleAddBtn: document.getElementById('rule-add-button'),
  rulesNotice: document.getElementById('rules-notice'),
  testerInput: document.getElementById('tester-input'),
  testerRunBtn: document.getElementById('tester-run-button'),
  testerResult: document.getElementById('tester-result'),
  rulesApplyQueue: document.getElementById('rules-apply-queue'),
  rulesResetDefaults: document.getElementById('rules-reset-defaults'),
  rulesList: document.getElementById('rules-list'),
  ruleTemplate: document.getElementById('rule-item-template')
};

const selectedIds = new Set();
const seenQueueIds = new Set();
const historySelectedIds = new Set();
const seenHistoryIds = new Set();

let historyCurrentPage = 1;
let historyPageSize = 50;
let cachedHistory = null;
let isHistoryCacheFresh = false;

const PLACEHOLDER_THUMBNAIL = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="72" viewBox="0 0 96 72">' +
  '<rect width="96" height="72" fill="#1e2430" rx="4"/>' +
  '<path d="M28 48l12-16 10 12 12-16 16 20H18z" fill="#3b4252"/>' +
  '<circle cx="34" cy="24" r="5" fill="#4c566a"/>' +
  '</svg>'
);

function derivedThumbnailUrl(url) {
  if (!url || typeof url !== 'string') return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('static01.nyt.com')) {
      return url.replace(/-(?:superJumbo|articleLarge|videoLarge|popup)\.(jpe?g|png|webp)/i, '-thumbStandard.$1');
    }
    if (parsed.hostname.includes('images.nypl.org')) {
      return url.replace(/([?&]t=)[wrf]/i, '$1b');
    }
    if (parsed.hostname.includes('iiif.nypl.org')) {
      return url.replace(/\/full\/[^/]+\/0\/default\.(jpe?g|png|webp)/i, '/full/!120,90/0/default.$1');
    }
    if (parsed.pathname.includes('/_next/image')) {
      return url.replace(/([?&])w=\d+/i, '$1w=96').replace(/([?&])q=\d+/i, '$1q=60');
    }
  } catch {}
  return null;
}

async function createThumbnailDataUrl(blob) {
  try {
    if (typeof createImageBitmap !== 'function') return null;
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 72;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, 96, 72);
    return canvas.toDataURL('image/jpeg', 0.6);
  } catch {
    return null;
  }
}

const textEncoder = new TextEncoder();
const crcTable = new Uint32Array(256).map((_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  return value >>> 0;
});

function send(type, payload = {}) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type, ...payload }, (response) => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else if (!response?.ok) reject(new Error(response?.error || 'The extension did not complete that request.'));
      else resolve(response.result);
    });
  });
}

function extractUrls(input) {
  if (!input || typeof input !== 'string') return [];
  // Unescape JSON-encoded forward slashes \/ -> /
  const cleaned = input.replace(/\\\//g, '/');
  // Match standard HTTP/HTTPS URLs
  const urlRegex = /https?:\/\/[^\s"'`<>{}|\\^]+/gi;
  const matches = cleaned.match(urlRegex) || [];
  if (matches.length > 0) {
    return matches.map((url) => url.replace(/[),;.]+$/, '').trim()).filter(Boolean);
  }
  // Fallback to line-by-line if no regex matches
  return input.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
}

function filenameFromUrl(url) {
  try {
    return decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).pop() || url);
  } catch {
    return url;
  }
}

function setNotice(message) {
  elements.notice.textContent = message;
}

function setHistoryNotice(message) {
  elements.historyNotice.textContent = message;
}

function setRulesNotice(message) {
  elements.rulesNotice.textContent = message;
}

function switchTab(tabName) {
  const tabs = [
    { name: 'queue', btn: elements.tabBtnQueue, view: elements.viewQueue },
    { name: 'history', btn: elements.tabBtnHistory, view: elements.viewHistory },
    { name: 'rules', btn: elements.tabBtnRules, view: elements.viewRules }
  ];

  for (const tab of tabs) {
    const isActive = tab.name === tabName;
    tab.btn.classList.toggle('active', isActive);
    tab.view.hidden = !isActive;
  }
}

elements.tabBtnQueue.addEventListener('click', () => switchTab('queue'));
elements.tabBtnHistory.addEventListener('click', () => {
  switchTab('history');
  void renderHistory();
  void send('history:backfill-thumbnails').catch(() => {});
});
elements.tabBtnRules.addEventListener('click', () => {
  switchTab('rules');
  void renderRules();
});

// Selection controls for active queue
function updateSelectionControls(queue) {
  const selectable = queue.filter((item) => item.status === 'queued');
  const selectableIds = new Set(selectable.map((item) => item.id));
  for (const item of selectable) {
    if (!seenQueueIds.has(item.id)) selectedIds.add(item.id);
    seenQueueIds.add(item.id);
  }
  for (const id of selectedIds) {
    if (!selectableIds.has(id)) selectedIds.delete(id);
  }
  for (const id of seenQueueIds) {
    if (!queue.some((item) => item.id === id)) seenQueueIds.delete(id);
  }

  const selectedCount = selectable.filter((item) => selectedIds.has(item.id)).length;
  elements.downloadAll.disabled = selectable.length === 0;
  elements.downloadSelected.disabled = selectedCount === 0;
  elements.selectAll.disabled = selectable.length === 0;
  elements.selectAll.checked = selectable.length > 0 && selectedCount === selectable.length;
  elements.selectAll.indeterminate = selectedCount > 0 && selectedCount < selectable.length;
}

// Selection controls for history
function updateHistorySelectionControls(allFiltered, pageItems = []) {
  const allIds = new Set(allFiltered.map((item) => item.id));
  for (const id of historySelectedIds) {
    if (!allIds.has(id)) historySelectedIds.delete(id);
  }

  const pageCount = pageItems.length;
  const pageSelectedCount = pageItems.filter((item) => historySelectedIds.has(item.id)).length;
  const totalSelected = historySelectedIds.size;

  elements.historySelectAll.disabled = pageCount === 0;
  elements.historySelectAll.checked = pageCount > 0 && pageSelectedCount === pageCount;
  elements.historySelectAll.indeterminate = pageSelectedCount > 0 && pageSelectedCount < pageCount;

  if (elements.historySelectAllText) {
    elements.historySelectAllText.textContent = pageCount > 0
      ? `Select all on this page (${pageCount})`
      : 'Select all on this page';
  }

  elements.historyRequeueSelected.disabled = totalSelected === 0;
  elements.historyRequeueSelected.textContent = totalSelected > 0
    ? `Re-queue selected (${totalSelected})`
    : 'Re-queue selected';

  elements.historyDeleteSelected.disabled = totalSelected === 0;
  elements.historyDeleteSelected.textContent = totalSelected > 0
    ? `Delete selected (${totalSelected})`
    : 'Delete selected';
}

// Local rule transformation (used by tester and client previews)
function applyRulesLocally(rawUrl, rules) {
  let url = rawUrl;
  const appliedRules = [];

  for (const rule of rules) {
    if (!rule.enabled || !rule.search) continue;

    if (rule.domain && rule.domain.trim()) {
      try {
        const parsed = new URL(url);
        const domain = rule.domain.trim().toLowerCase();
        if (parsed.hostname.toLowerCase() !== domain && !parsed.hostname.toLowerCase().endsWith('.' + domain)) {
          continue;
        }
      } catch {
        continue;
      }
    }

    try {
      const before = url;
      if (rule.isRegex) {
        const regex = new RegExp(rule.search, 'gi');
        url = url.replace(regex, rule.replace || '');
      } else {
        url = url.replaceAll(rule.search, rule.replace || '');
      }
      if (rule.decodeUrl) {
        try {
          url = decodeURIComponent(url);
        } catch {
          // If malformed URI, leave as is
        }
      }
      if (url !== before) {
        appliedRules.push(rule.name || rule.search);
      }
    } catch {
      // Ignore invalid regex
    }
  }

  return { url, appliedRules };
}

// ZIP generation
function crc32(bytes) {
  let value = 0xffffffff;
  for (const byte of bytes) value = crcTable[(value ^ byte) & 0xff] ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}

function setUint16(bytes, offset, value) {
  new DataView(bytes.buffer).setUint16(offset, value, true);
}

function setUint32(bytes, offset, value) {
  new DataView(bytes.buffer).setUint32(offset, value, true);
}

function zipDateTime(date) {
  const year = Math.max(date.getFullYear(), 1980) - 1980;
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
    date: (year << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
  };
}

function joinBytes(parts) {
  const output = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

function archiveFilename(url, index, usedNames) {
  const stem = filenameFromUrl(url).replace(/[\\/:*?"<>|]/g, '-').trim() || `image-${index + 1}`;
  const extensionMatch = stem.match(/(\.[a-z0-9]{2,5})$/i);
  const base = extensionMatch ? stem.slice(0, -extensionMatch[1].length) : stem;
  const extension = extensionMatch ? extensionMatch[1] : '';
  let candidate = stem;
  let suffix = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    candidate = `${base}-${suffix}${extension}`;
    suffix += 1;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

function createZip(entries) {
  const now = zipDateTime(new Date());
  const localParts = [];
  const directoryParts = [];
  let offset = 0;

  for (const entry of entries) {
    const name = textEncoder.encode(entry.name);
    const data = entry.data;
    const checksum = crc32(data);
    const localHeader = new Uint8Array(30 + name.length);
    setUint32(localHeader, 0, 0x04034b50);
    setUint16(localHeader, 4, 20);
    setUint16(localHeader, 6, 0x0800);
    setUint16(localHeader, 8, 0);
    setUint16(localHeader, 10, now.time);
    setUint16(localHeader, 12, now.date);
    setUint32(localHeader, 14, checksum);
    setUint32(localHeader, 18, data.length);
    setUint32(localHeader, 22, data.length);
    setUint16(localHeader, 26, name.length);
    localHeader.set(name, 30);
    localParts.push(localHeader, data);

    const directoryHeader = new Uint8Array(46 + name.length);
    setUint32(directoryHeader, 0, 0x02014b50);
    setUint16(directoryHeader, 4, 20);
    setUint16(directoryHeader, 6, 20);
    setUint16(directoryHeader, 8, 0x0800);
    setUint16(directoryHeader, 10, 0);
    setUint16(directoryHeader, 12, now.time);
    setUint16(directoryHeader, 14, now.date);
    setUint32(directoryHeader, 16, checksum);
    setUint32(directoryHeader, 20, data.length);
    setUint32(directoryHeader, 24, data.length);
    setUint16(directoryHeader, 28, name.length);
    setUint32(directoryHeader, 42, offset);
    directoryHeader.set(name, 46);
    directoryParts.push(directoryHeader);
    offset += localHeader.length + data.length;
  }

  const directory = joinBytes(directoryParts);
  const end = new Uint8Array(22);
  setUint32(end, 0, 0x06054b50);
  setUint16(end, 8, entries.length);
  setUint16(end, 10, entries.length);
  setUint32(end, 12, directory.length);
  setUint32(end, 16, offset);
  return new Blob([joinBytes([...localParts, directory, end])], { type: 'application/zip' });
}

async function downloadSelectedAsZip(queue) {
  const items = queue.filter((item) => item.status === 'queued' && selectedIds.has(item.id));
  if (!items.length) {
    setNotice('Select at least one validated image first.');
    return;
  }

  elements.downloadSelected.disabled = true;
  const entries = [];
  const problems = [];
  const usedNames = new Set();

  for (const [index, item] of items.entries()) {
    setNotice(`Preparing ${index + 1} of ${items.length} for ZIP...`);
    try {
      const response = await fetch(item.url, { redirect: 'follow', credentials: 'omit' });
      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !contentType.toLowerCase().startsWith('image/')) {
        throw new Error(!response.ok ? `HTTP ${response.status}` : 'response was not an image');
      }
      const entryName = archiveFilename(item.url, index, usedNames);
      const blob = await response.blob();
      const data = new Uint8Array(await blob.arrayBuffer());
      const thumbnail = await createThumbnailDataUrl(blob);
      entries.push({
        name: entryName,
        data,
        thumbnail,
        item
      });
    } catch {
      problems.push(filenameFromUrl(item.url));
    }
  }

  if (entries.length) {
    const zipUrl = URL.createObjectURL(createZip(entries));
    const date = new Date().toISOString().slice(0, 10);
    const zipFilename = `gazillions-${date}.zip`;
    await chrome.downloads.download({
      url: zipUrl,
      filename: `Gazillions/${zipFilename}`,
      conflictAction: 'uniquify',
      saveAs: false
    });
    window.setTimeout(() => URL.revokeObjectURL(zipUrl), 60_000);

    // Record all successfully packed images into download history
    const historyEntries = entries.map((entry) => ({
      id: crypto.randomUUID(),
      url: entry.item.url,
      originalUrl: entry.item.originalUrl || entry.item.url,
      filename: entry.name,
      sourcePage: entry.item.sourcePage || '',
      downloadedAt: new Date().toISOString(),
      downloadType: 'zip',
      zipFilename,
      fileSize: entry.data.length,
      thumbnail: entry.thumbnail || null,
      contentType: entry.item.contentType || null
    }));

    await send('history:add-batch', { entries: historyEntries });

    // Mark queued items as downloaded
    for (const entry of entries) {
      entry.item.status = 'downloaded';
    }
  }

  selectedIds.clear();
  if (!entries.length) {
    setNotice('None of the selected images could be retrieved. No ZIP was created.');
  } else {
    setNotice(problems.length
      ? `Downloaded a ZIP with ${entries.length} image${entries.length === 1 ? '' : 's'}; ${problems.length} could not be retrieved.`
      : `Downloaded a ZIP with ${entries.length} image${entries.length === 1 ? '' : 's'}.`);
  }
  await renderQueue();
  void updateBadges();
}

async function updateBadges() {
  try {
    const queue = await send('queue:get');
    elements.queueBadge.textContent = queue.length;

    const history = await send('history:get');
    elements.historyBadge.textContent = history.length;

    const rules = await send('rules:get');
    elements.rulesBadge.textContent = rules.filter((r) => r.enabled).length;
  } catch {
    // Badges update silently
  }
}

// ---------------------- QUEUE RENDERING ----------------------
async function renderQueue() {
  const queue = await send('queue:get');
  elements.list.replaceChildren();

  const counts = queue.reduce((total, item) => {
    total[item.status] = (total[item.status] || 0) + 1;
    return total;
  }, {});

  elements.summary.textContent = queue.length
    ? `${queue.length} item${queue.length === 1 ? '' : 's'} - ${counts.queued || 0} queued, ${counts.downloaded || 0} downloaded, ${counts.failed || 0} unavailable`
    : 'No images queued yet.';

  elements.queueBadge.textContent = queue.length;
  updateSelectionControls(queue);
  elements.clear.disabled = queue.length === 0;

  if (!queue.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'Add images from a page or paste direct URLs to begin.';
    elements.list.append(empty);
    return;
  }

  for (const item of queue) {
    const fragment = elements.template.content.cloneNode(true);
    const previewLink = fragment.querySelector('.queue-preview-link');
    const image = fragment.querySelector('.preview');
    const checkbox = fragment.querySelector('.select-item');
    const link = fragment.querySelector('.url');
    const rewrittenBadge = fragment.querySelector('.badge-rewritten');
    const source = fragment.querySelector('.source');
    const status = fragment.querySelector('.status');
    const download = fragment.querySelector('.download-one');
    const remove = fragment.querySelector('.remove-one');
    const canDownload = item.status === 'queued';

    if (previewLink) previewLink.href = item.url;
    const derived = derivedThumbnailUrl(item.url);
    image.src = derived || item.url;
    image.addEventListener('error', () => {
      if (image.src !== item.url) {
        image.src = item.url;
      } else {
        image.hidden = true;
      }
    });

    checkbox.checked = selectedIds.has(item.id);
    checkbox.disabled = !canDownload;
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) selectedIds.add(item.id);
      else selectedIds.delete(item.id);
      updateSelectionControls(queue);
    });

    link.href = item.url;
    link.textContent = filenameFromUrl(item.url);

    if (item.wasRewritten || (item.originalUrl && item.originalUrl !== item.url)) {
      rewrittenBadge.hidden = false;
      rewrittenBadge.title = `Transformed by rewrite rule (original: ${item.originalUrl || item.url})`;
    }

    source.textContent = item.sourcePage ? `From ${item.sourcePage}` : 'Added manually';
    status.textContent = item.error || item.status;
    status.dataset.state = item.status;

    download.disabled = !canDownload;
    download.addEventListener('click', async () => {
      download.disabled = true;
      setNotice('Starting download...');
      try {
        await send('queue:download', { id: item.id });
        setNotice('Download started.');
      } catch (error) {
        setNotice(error.message);
      }
      await renderQueue();
      void updateBadges();
    });

    remove.addEventListener('click', async () => {
      selectedIds.delete(item.id);
      await send('queue:remove', { id: item.id });
      await renderQueue();
      void updateBadges();
    });

    elements.list.append(fragment);
  }
}

function extractDomain(urlStr) {
  if (!urlStr || typeof urlStr !== 'string') return '';
  try {
    const parsed = new URL(urlStr);
    return parsed.hostname.toLowerCase();
  } catch {
    return '';
  }
}

function getFilteredHistory(historyList) {
  const rawSearch = (elements.historySearch?.value || '').trim();
  const selectedDomain = (elements.historyDomainFilter?.value || '').toLowerCase().trim();

  let searchQuery = rawSearch.toLowerCase();
  let domainFilter = selectedDomain;

  // Support syntax like domain:example.com or site:example.com in the search box
  const domainSyntaxMatch = searchQuery.match(/(?:domain|site):([^\s]+)/i);
  if (domainSyntaxMatch) {
    domainFilter = domainSyntaxMatch[1].toLowerCase();
    searchQuery = searchQuery.replace(domainSyntaxMatch[0], '').trim();
  }

  return historyList.filter((item) => {
    const itemDomain = extractDomain(item.url);
    const sourceDomain = extractDomain(item.sourcePage);

    // Apply domain filter if active
    if (domainFilter) {
      const matchesDomain = (itemDomain && (itemDomain === domainFilter || itemDomain.endsWith('.' + domainFilter) || itemDomain.includes(domainFilter))) ||
                            (sourceDomain && (sourceDomain === domainFilter || sourceDomain.endsWith('.' + domainFilter) || sourceDomain.includes(domainFilter)));
      if (!matchesDomain) return false;
    }

    // Apply live search text if entered
    if (searchQuery) {
      const matchesText = (item.filename || '').toLowerCase().includes(searchQuery) ||
                          (item.url || '').toLowerCase().includes(searchQuery) ||
                          (item.sourcePage || '').toLowerCase().includes(searchQuery) ||
                          (item.zipFilename || '').toLowerCase().includes(searchQuery) ||
                          itemDomain.includes(searchQuery) ||
                          sourceDomain.includes(searchQuery);
      if (!matchesText) return false;
    }

    return true;
  });
}

function updateHistoryDomainOptions(historyList) {
  if (!elements.historyDomainFilter) return;

  const currentSelection = elements.historyDomainFilter.value;
  const domainCounts = new Map();

  for (const item of historyList) {
    const d = extractDomain(item.url) || extractDomain(item.sourcePage);
    if (d) {
      domainCounts.set(d, (domainCounts.get(d) || 0) + 1);
    }
  }

  // Sort domains by count descending, then alphabetically
  const sortedDomains = Array.from(domainCounts.entries()).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return a[0].localeCompare(b[0]);
  });

  elements.historyDomainFilter.replaceChildren();

  const allOption = document.createElement('option');
  allOption.value = '';
  allOption.textContent = `All Domains (${historyList.length})`;
  elements.historyDomainFilter.append(allOption);

  for (const [domain, count] of sortedDomains) {
    const opt = document.createElement('option');
    opt.value = domain;
    opt.textContent = `${domain} (${count})`;
    elements.historyDomainFilter.append(opt);
  }

  // Restore previous selection if still available
  if (currentSelection && domainCounts.has(currentSelection)) {
    elements.historyDomainFilter.value = currentSelection;
  } else {
    elements.historyDomainFilter.value = '';
  }
}

// ---------------------- HISTORY RENDERING ----------------------
async function renderHistory(forceFetch = false) {
  if (!cachedHistory || forceFetch || !isHistoryCacheFresh) {
    cachedHistory = await send('history:get');
    isHistoryCacheFresh = true;
    updateHistoryDomainOptions(cachedHistory);
  }

  const history = cachedHistory;
  elements.historyBadge.textContent = history.length;

  if (elements.historySearchClear) {
    elements.historySearchClear.hidden = !(elements.historySearch?.value || '');
  }

  const filtered = getFilteredHistory(history);

  const rawSearch = (elements.historySearch?.value || '').trim();
  const selectedDomain = (elements.historyDomainFilter?.value || '').trim();
  const hasFilter = filtered.length !== history.length || Boolean(rawSearch || selectedDomain);

  if (hasFilter) {
    const filterParts = [];
    if (selectedDomain) filterParts.push(`domain: ${selectedDomain}`);
    if (rawSearch) filterParts.push(`matching "${rawSearch}"`);
    elements.historySummary.textContent = `Showing ${filtered.length} of ${history.length} downloaded files (${filterParts.join(', ')}).`;
  } else {
    const zipCount = history.filter((item) => item.downloadType === 'zip').length;
    const directCount = history.filter((item) => item.downloadType === 'individual').length;
    elements.historySummary.textContent = history.length
      ? `${history.length} downloaded file${history.length === 1 ? '' : 's'} recorded (${directCount} direct, ${zipCount} in ZIPs).`
      : 'No download history recorded yet.';
  }

  elements.historyClearAll.disabled = history.length === 0;
  elements.historyExportCsv.disabled = history.length === 0;
  elements.historyExportJson.disabled = history.length === 0;

  // Pagination calculations
  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / historyPageSize));
  if (historyCurrentPage > totalPages) historyCurrentPage = totalPages;
  if (historyCurrentPage < 1) historyCurrentPage = 1;

  const startIndex = (historyCurrentPage - 1) * historyPageSize;
  const endIndex = Math.min(startIndex + historyPageSize, totalItems);
  const pageItems = filtered.slice(startIndex, endIndex);

  // Update pagination indicators and buttons
  const showPagination = totalItems > historyPageSize;
  if (elements.historyPaginationTop) elements.historyPaginationTop.hidden = !showPagination;
  if (elements.historyPaginationBottom) elements.historyPaginationBottom.hidden = !showPagination;

  const pageInfoStr = totalItems > 0
    ? `Page ${historyCurrentPage} of ${totalPages} (${startIndex + 1}–${endIndex} of ${totalItems})`
    : 'Page 0 of 0';

  if (elements.historyPageInfoTop) elements.historyPageInfoTop.textContent = pageInfoStr;
  if (elements.historyPageInfoBottom) elements.historyPageInfoBottom.textContent = pageInfoStr;
  if (elements.historyPrevTop) elements.historyPrevTop.disabled = historyCurrentPage <= 1;
  if (elements.historyPrevBottom) elements.historyPrevBottom.disabled = historyCurrentPage <= 1;
  if (elements.historyNextTop) elements.historyNextTop.disabled = historyCurrentPage >= totalPages;
  if (elements.historyNextBottom) elements.historyNextBottom.disabled = historyCurrentPage >= totalPages;

  updateHistorySelectionControls(filtered, pageItems);
  elements.historyList.replaceChildren();

  if (!filtered.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    if (history.length === 0) {
      empty.textContent = 'Files downloaded individually or as ZIP archives will be listed here.';
    } else {
      empty.textContent = 'No history items match your search or domain filter. Click here to reset filters.';
      empty.style.cursor = 'pointer';
      empty.addEventListener('click', () => {
        elements.historySearch.value = '';
        if (elements.historySearchClear) elements.historySearchClear.hidden = true;
        if (elements.historyDomainFilter) elements.historyDomainFilter.value = '';
        historyCurrentPage = 1;
        void renderHistory();
      });
    }
    elements.historyList.append(empty);
    return;
  }

  for (const item of pageItems) {
    const fragment = elements.historyTemplate.content.cloneNode(true);
    const checkbox = fragment.querySelector('.history-select-item');
    const previewLink = fragment.querySelector('.history-preview-link');
    const image = fragment.querySelector('.preview');
    const filenameLink = fragment.querySelector('.history-filename-link');
    const filename = fragment.querySelector('.history-filename');
    const badgeType = fragment.querySelector('.badge-download-type');
    const domainPill = fragment.querySelector('.history-domain-pill');
    const link = fragment.querySelector('.history-url');
    const sourceLink = fragment.querySelector('.history-source');
    const time = fragment.querySelector('.history-time');
    const openBtn = fragment.querySelector('.history-open-btn');
    const requeueBtn = fragment.querySelector('.history-requeue-one');
    const copyBtn = fragment.querySelector('.history-copy-one');
    const removeBtn = fragment.querySelector('.history-remove-one');

    checkbox.checked = historySelectedIds.has(item.id);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) historySelectedIds.add(item.id);
      else historySelectedIds.delete(item.id);
      updateHistorySelectionControls(filtered, pageItems);
    });

    // Wire all links to open full-resolution master image in new tab
    if (previewLink) previewLink.href = item.url;
    if (filenameLink) filenameLink.href = item.url;
    if (link) {
      link.href = item.url;
      link.textContent = item.url;
    }
    if (openBtn) openBtn.href = item.url;

    if (sourceLink) {
      if (item.sourcePage) {
        sourceLink.href = item.sourcePage;
        sourceLink.textContent = `From: ${item.sourcePage}`;
        sourceLink.title = `Open source webpage: ${item.sourcePage}`;
      } else {
        sourceLink.removeAttribute('href');
        sourceLink.textContent = 'Added manually';
        sourceLink.title = '';
      }
    }

    if (filename) {
      filename.textContent = item.filename || filenameFromUrl(item.url);
    }

    // Thumbnail loading strategy:
    // 1. Use stored thumbnail data URL if available
    // 2. Or use derived tiny CDN thumbnail if available
    // 3. Fallback to inline SVG placeholder (never load full-size master image in <img>)
    const derived = derivedThumbnailUrl(item.url);
    const thumbUrl = item.thumbnail || derived || PLACEHOLDER_THUMBNAIL;
    image.src = thumbUrl;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.alt = item.filename || 'Thumbnail';

    image.addEventListener('error', () => {
      if (image.src !== PLACEHOLDER_THUMBNAIL) {
        image.src = PLACEHOLDER_THUMBNAIL;
      }
    });

    // If item doesn't have a thumbnail yet, request background service worker to generate one
    if (!item.thumbnail && !derived) {
      void send('history:request-thumbnail', { id: item.id, url: item.url })
        .then((res) => {
          if (res?.thumbnail) {
            item.thumbnail = res.thumbnail;
            if (image.src !== res.thumbnail) {
              image.src = res.thumbnail;
            }
          }
        })
        .catch(() => {});
    }

    badgeType.textContent = item.downloadType === 'zip' ? `ZIP: ${item.zipFilename || 'archive'}` : 'Direct';
    badgeType.dataset.type = item.downloadType;

    const itemDomain = extractDomain(item.url) || extractDomain(item.sourcePage);
    if (domainPill) {
      if (itemDomain) {
        domainPill.textContent = itemDomain;
        domainPill.hidden = false;
        const isDomainActive = elements.historyDomainFilter && elements.historyDomainFilter.value === itemDomain;
        if (isDomainActive) {
          domainPill.classList.add('active');
          domainPill.title = `Currently filtering by ${itemDomain} (click to clear)`;
        } else {
          domainPill.classList.remove('active');
          domainPill.title = `Filter history by ${itemDomain}`;
        }

        domainPill.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (elements.historyDomainFilter) {
            if (elements.historyDomainFilter.value === itemDomain) {
              elements.historyDomainFilter.value = '';
            } else {
              elements.historyDomainFilter.value = itemDomain;
            }
            historyCurrentPage = 1;
            void renderHistory();
          }
        });
      } else {
        domainPill.hidden = true;
      }
    }

    const formattedDate = item.downloadedAt ? new Date(item.downloadedAt).toLocaleString() : 'Unknown date';
    const sizeStr = item.fileSize ? ` • ${(item.fileSize / 1024).toFixed(1)} KB` : '';
    time.textContent = `Downloaded: ${formattedDate}${sizeStr}`;

    requeueBtn.addEventListener('click', async () => {
      requeueBtn.disabled = true;
      try {
        await send('queue:add', { urls: [item.url], sourcePage: item.sourcePage });
        switchTab('queue');
        await renderQueue();
        setNotice('Re-queued image from history.');
      } catch (error) {
        setHistoryNotice(`Could not re-queue: ${error.message}`);
      } finally {
        requeueBtn.disabled = false;
      }
    });

    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(item.url);
        const originalText = copyBtn.textContent;
        copyBtn.textContent = 'Copied!';
        window.setTimeout(() => { copyBtn.textContent = originalText; }, 1500);
      } catch {
        setHistoryNotice('Could not copy URL to clipboard.');
      }
    });

    removeBtn.addEventListener('click', async () => {
      historySelectedIds.delete(item.id);
      await send('history:remove', { id: item.id });
      isHistoryCacheFresh = false;
      await renderHistory();
      void updateBadges();
    });

    elements.historyList.append(fragment);
  }
}

// ---------------------- RULES RENDERING ----------------------
async function renderRules() {
  const rules = await send('rules:get');
  elements.rulesBadge.textContent = rules.filter((r) => r.enabled).length;
  elements.rulesList.replaceChildren();

  if (!rules.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'No rewrite rules configured. Click "Reset to presets" to restore recommended defaults.';
    elements.rulesList.append(empty);
    return;
  }

  for (const rule of rules) {
    const fragment = elements.ruleTemplate.content.cloneNode(true);
    const enabledCheckbox = fragment.querySelector('.rule-enabled-checkbox');
    const nameEl = fragment.querySelector('.rule-name');
    const domainTag = fragment.querySelector('.rule-domain-tag');
    const regexTag = fragment.querySelector('.rule-regex-tag');
    const searchCode = fragment.querySelector('.rule-search-code');
    const replaceCode = fragment.querySelector('.rule-replace-code');
    const deleteBtn = fragment.querySelector('.rule-delete-button');

    enabledCheckbox.checked = !!rule.enabled;
    enabledCheckbox.addEventListener('change', async () => {
      rule.enabled = enabledCheckbox.checked;
      await send('rules:save', { rules });
      elements.rulesBadge.textContent = rules.filter((r) => r.enabled).length;
    });

    nameEl.textContent = rule.name || 'Unnamed rule';

    if (rule.domain && rule.domain.trim()) {
      domainTag.textContent = rule.domain.trim();
    } else {
      domainTag.textContent = 'All domains';
    }

    if (rule.isRegex) {
      regexTag.hidden = false;
    }

    searchCode.textContent = rule.search;
    replaceCode.textContent = rule.replace !== '' ? rule.replace : '(empty / remove)';

    deleteBtn.addEventListener('click', async () => {
      const remaining = rules.filter((r) => r.id !== rule.id);
      await send('rules:save', { rules: remaining });
      await renderRules();
      void updateBadges();
      setRulesNotice(`Removed rule "${rule.name}".`);
    });

    elements.rulesList.append(fragment);
  }
}

// Add direct URLs button handler (with smart URL extraction)
elements.add.addEventListener('click', async () => {
  const raw = elements.input.value;
  const urls = extractUrls(raw);
  if (!urls.length) {
    setNotice('Paste at least one direct image URL or text/JSON containing URLs.');
    return;
  }
  elements.add.disabled = true;
  try {
    const result = await send('queue:add', { urls });
    elements.input.value = '';
    setNotice(`Added ${result.added}; ${result.failed} unavailable or non-image; ${result.skipped} skipped.`);
    await renderQueue();
    void updateBadges();
  } catch (error) {
    setNotice(error.message);
  } finally {
    elements.add.disabled = false;
  }
});

elements.downloadAll.addEventListener('click', async () => {
  const queue = await send('queue:get');
  const pending = queue.filter((item) => item.status === 'queued');
  elements.downloadAll.disabled = true;
  for (const [index, item] of pending.entries()) {
    setNotice(`Starting ${index + 1} of ${pending.length}...`);
    try {
      await send('queue:download', { id: item.id });
    } catch (error) {
      setNotice(error.message);
    }
  }
  setNotice(`Started ${pending.length} download${pending.length === 1 ? '' : 's'}.`);
  await renderQueue();
  void updateBadges();
});

elements.downloadSelected.addEventListener('click', async () => {
  await downloadSelectedAsZip(await send('queue:get'));
});

elements.selectAll.addEventListener('change', async () => {
  const queue = await send('queue:get');
  const selectable = queue.filter((item) => item.status === 'queued');
  if (elements.selectAll.checked) {
    selectable.forEach((item) => selectedIds.add(item.id));
  } else {
    selectable.forEach((item) => selectedIds.delete(item.id));
  }
  await renderQueue();
});

elements.clear.addEventListener('click', async () => {
  selectedIds.clear();
  await send('queue:clear');
  setNotice('Queue cleared. Download history and existing files remain unchanged.');
  await renderQueue();
  void updateBadges();
});

// History actions
let historySearchDebounce = null;
elements.historySearch.addEventListener('input', () => {
  if (elements.historySearchClear) {
    elements.historySearchClear.hidden = !(elements.historySearch.value || '');
  }
  clearTimeout(historySearchDebounce);
  historySearchDebounce = setTimeout(() => {
    historyCurrentPage = 1;
    void renderHistory();
  }, 35);
});

if (elements.historySearchClear) {
  elements.historySearchClear.addEventListener('click', () => {
    elements.historySearch.value = '';
    elements.historySearchClear.hidden = true;
    historyCurrentPage = 1;
    elements.historySearch.focus();
    void renderHistory();
  });
}

if (elements.historyDomainFilter) {
  elements.historyDomainFilter.addEventListener('change', () => {
    historyCurrentPage = 1;
    void renderHistory();
  });
}

if (elements.historyPageSize) {
  elements.historyPageSize.addEventListener('change', async () => {
    historyPageSize = parseInt(elements.historyPageSize.value, 10) || 50;
    historyCurrentPage = 1;
    try {
      await chrome.storage.local.set({ historyPageSize });
    } catch {
      // Storage save silent fallback
    }
    await renderHistory();
  });
}

const goToPrevPage = () => {
  if (historyCurrentPage > 1) {
    historyCurrentPage -= 1;
    void renderHistory();
  }
};

const goToNextPage = () => {
  historyCurrentPage += 1;
  void renderHistory();
};

if (elements.historyPrevTop) elements.historyPrevTop.addEventListener('click', goToPrevPage);
if (elements.historyNextTop) elements.historyNextTop.addEventListener('click', goToNextPage);
if (elements.historyPrevBottom) elements.historyPrevBottom.addEventListener('click', goToPrevPage);
if (elements.historyNextBottom) elements.historyNextBottom.addEventListener('click', goToNextPage);

elements.historySelectAll.addEventListener('change', async () => {
  const history = cachedHistory || await send('history:get');
  const filtered = getFilteredHistory(history);

  const totalPages = Math.max(1, Math.ceil(filtered.length / historyPageSize));
  if (historyCurrentPage > totalPages) historyCurrentPage = totalPages;
  if (historyCurrentPage < 1) historyCurrentPage = 1;

  const startIndex = (historyCurrentPage - 1) * historyPageSize;
  const pageItems = filtered.slice(startIndex, startIndex + historyPageSize);

  if (elements.historySelectAll.checked) {
    pageItems.forEach((item) => historySelectedIds.add(item.id));
  } else {
    pageItems.forEach((item) => historySelectedIds.delete(item.id));
  }
  await renderHistory();
});

elements.historyRequeueSelected.addEventListener('click', async () => {
  const history = cachedHistory || await send('history:get');
  const itemsToRequeue = history.filter((item) => historySelectedIds.has(item.id));
  if (!itemsToRequeue.length) return;

  elements.historyRequeueSelected.disabled = true;
  const urls = itemsToRequeue.map((item) => item.url);
  try {
    const result = await send('queue:add', { urls });
    historySelectedIds.clear();
    switchTab('queue');
    await renderQueue();
    setNotice(`Re-queued ${result.added} image${result.added === 1 ? '' : 's'} from history.`);
  } catch (error) {
    setHistoryNotice(`Could not re-queue items: ${error.message}`);
  } finally {
    elements.historyRequeueSelected.disabled = false;
  }
});

elements.historyDeleteSelected.addEventListener('click', async () => {
  if (!historySelectedIds.size) return;
  const ids = Array.from(historySelectedIds);
  await send('history:remove', { ids });
  historySelectedIds.clear();
  isHistoryCacheFresh = false;
  setHistoryNotice(`Deleted ${ids.length} item${ids.length === 1 ? '' : 's'} from history.`);
  await renderHistory(true);
  void updateBadges();
});

elements.historyClearAll.addEventListener('click', async () => {
  if (!window.confirm('Are you sure you want to clear your entire download history?')) return;
  historySelectedIds.clear();
  await send('history:clear');
  isHistoryCacheFresh = false;
  setHistoryNotice('Download history cleared.');
  await renderHistory(true);
  void updateBadges();
});

elements.historyExportCsv.addEventListener('click', async () => {
  const history = await send('history:get');
  if (!history.length) return;

  const headers = ['ID', 'Filename', 'URL', 'SourcePage', 'DownloadedAt', 'DownloadType', 'ZipFilename', 'FileSize'];
  const rows = history.map((item) => [
    `"${item.id || ''}"`,
    `"${(item.filename || '').replace(/"/g, '""')}"`,
    `"${(item.url || '').replace(/"/g, '""')}"`,
    `"${(item.sourcePage || '').replace(/"/g, '""')}"`,
    `"${item.downloadedAt || ''}"`,
    `"${item.downloadType || ''}"`,
    `"${(item.zipFilename || '').replace(/"/g, '""')}"`,
    item.fileSize || 0
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gazillions-history-${dateStr}.csv`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
});

elements.historyExportJson.addEventListener('click', async () => {
  const history = await send('history:get');
  if (!history.length) return;

  const jsonContent = JSON.stringify(history, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gazillions-history-${dateStr}.json`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
});

// Rules actions
elements.ruleAddBtn.addEventListener('click', async () => {
  const name = elements.ruleNameInput.value.trim();
  const domain = elements.ruleDomainInput.value.trim();
  const search = elements.ruleSearchInput.value.trim();
  const replace = elements.ruleReplaceInput.value.trim();
  const isRegex = elements.ruleRegexInput.checked;
  const decodeUrl = elements.ruleDecodeInput.checked;

  if (!search) {
    setRulesNotice('Please specify the string or pattern to look for.');
    return;
  }

  // Validate regex syntax if checkbox is checked
  if (isRegex) {
    try {
      new RegExp(search);
    } catch (e) {
      setRulesNotice(`Invalid Regular Expression: ${e.message}`);
      return;
    }
  }

  const rules = await send('rules:get');
  const newRule = {
    id: `custom-rule-${crypto.randomUUID()}`,
    name: name || `Replace "${search}" with "${replace}"`,
    domain,
    search,
    replace,
    isRegex,
    decodeUrl,
    enabled: true
  };

  rules.push(newRule);
  await send('rules:save', { rules });

  elements.ruleNameInput.value = '';
  elements.ruleDomainInput.value = '';
  elements.ruleSearchInput.value = '';
  elements.ruleReplaceInput.value = '';
  elements.ruleRegexInput.checked = false;
  elements.ruleDecodeInput.checked = false;

  setRulesNotice(`Added rule: "${newRule.name}".`);
  await renderRules();
  void updateBadges();
});

elements.testerRunBtn.addEventListener('click', async () => {
  const testUrl = elements.testerInput.value.trim();
  if (!testUrl) {
    elements.testerResult.hidden = true;
    return;
  }

  const rules = await send('rules:get');
  const { url, appliedRules } = applyRulesLocally(testUrl, rules);

  elements.testerResult.hidden = false;
  elements.testerResult.replaceChildren();

  const title = document.createElement('strong');
  title.textContent = appliedRules.length > 0
    ? `Transformed URL (${appliedRules.length} rule${appliedRules.length === 1 ? '' : 's'} applied: ${appliedRules.join(', ')}):`
    : 'No rules matched (URL unchanged):';
  elements.testerResult.append(title);

  const resultText = document.createElement('div');
  resultText.textContent = url;
  elements.testerResult.append(resultText);
});

elements.rulesResetDefaults.addEventListener('click', async () => {
  if (!window.confirm('Reset all rewrite rules back to default presets?')) return;
  await send('rules:reset');
  setRulesNotice('Reset rules to default presets (NYT SuperJumbo, TIME/WordPress dimension removal).');
  await renderRules();
  void updateBadges();
});

elements.rulesApplyQueue.addEventListener('click', async () => {
  elements.rulesApplyQueue.disabled = true;
  try {
    const result = await send('rules:apply-queue');
    setRulesNotice(`Applied active rules to queue: ${result.changedCount} item${result.changedCount === 1 ? '' : 's'} updated.`);
    await renderQueue();
    void updateBadges();
  } catch (error) {
    setRulesNotice(`Error applying rules: ${error.message}`);
  } finally {
    elements.rulesApplyQueue.disabled = false;
  }
});

chrome.storage.onChanged.addListener(() => {
  isHistoryCacheFresh = false;
  void renderQueue();
  void updateBadges();
  if (!elements.viewHistory.hidden) void renderHistory(true);
  if (!elements.viewRules.hidden) void renderRules();
});

try {
  chrome.storage.local.get(['historyPageSize'], (stored) => {
    if (stored && stored.historyPageSize) {
      historyPageSize = Number(stored.historyPageSize) || 50;
      if (elements.historyPageSize) {
        elements.historyPageSize.value = String(historyPageSize);
      }
    }
  });
} catch {
  // Silent fallback
}

void renderQueue();
void updateBadges();
