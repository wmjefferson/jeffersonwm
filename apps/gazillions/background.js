const QUEUE_KEY = 'imageIntakeQueue';
const HISTORY_KEY = 'imageIntakeHistory';
const RULES_KEY = 'imageIntakeRules';
const DOWNLOAD_FOLDER = 'Gazillions';
const pageTargetsByTabId = new Map();

const DEFAULT_RULES = [
  {
    id: 'nyt-articlelarge',
    name: 'NYT: articleLarge -> superJumbo',
    domain: 'static01.nyt.com',
    search: 'articleLarge',
    replace: 'superJumbo',
    isRegex: false,
    enabled: true
  },
  {
    id: 'nyt-videolarge',
    name: 'NYT: videoLarge -> superJumbo',
    domain: 'static01.nyt.com',
    search: 'videoLarge',
    replace: 'superJumbo',
    isRegex: false,
    enabled: true
  },
  {
    id: 'nyt-popup',
    name: 'NYT: popup -> superJumbo',
    domain: 'static01.nyt.com',
    search: 'popup',
    replace: 'superJumbo',
    isRegex: false,
    enabled: true
  },
  {
    id: 'nyt-threebytwosmall',
    name: 'NYT: threeByTwoSmallAt2X -> superJumbo',
    domain: 'static01.nyt.com',
    search: 'threeByTwoSmallAt2X',
    replace: 'superJumbo',
    isRegex: false,
    enabled: true
  },
  {
    id: 'wp-dimensions',
    name: 'TIME / WordPress: Remove dimension suffix (-WxH)',
    domain: '',
    search: '-\\d{2,4}x\\d{2,4}(?=\\.[a-zA-Z]{3,4})',
    replace: '',
    isRegex: true,
    enabled: true
  },
  {
    id: 'cdn-resize-params',
    name: 'TIME / CDNs: Strip resize query parameters',
    domain: 'time.com',
    search: '\\?(quality|w|resize|crop)=.*',
    replace: '',
    isRegex: true,
    enabled: false
  },
  {
    id: 'quality-100',
    name: 'Quality: quality=75 -> quality=100',
    domain: '',
    search: 'quality=75',
    replace: 'quality=100',
    isRegex: false,
    enabled: true
  },
  {
    id: 'format-auto-avif-jpeg',
    name: 'Format: &auto=avif -> &auto=jpeg',
    domain: '',
    search: '&auto=avif',
    replace: '&auto=jpeg',
    isRegex: false,
    enabled: true
  },
  {
    id: 'time-nextjs-w1080',
    name: 'TIME: Next.js width w=1080 (keep q)',
    domain: 'time.com',
    search: '(?<=[?&])w=\\d+',
    replace: 'w=1080',
    isRegex: true,
    enabled: true
  },
  {
    id: 'nextjs-unwrap-master',
    name: 'Next.js / TIME: Unwrap direct master image (no Save-As dialog)',
    domain: '',
    search: '^.*[?&]url=([^&]+).*$',
    replace: '$1',
    isRegex: true,
    decodeUrl: true,
    enabled: false
  },
  {
    id: 'strip-dl-param',
    name: 'Generic: Remove direct download parameter (dl=1)',
    domain: '',
    search: '([?&])dl=1(&|$)',
    replace: '$1',
    isRegex: true,
    decodeUrl: false,
    enabled: false
  }
];

function isSupportedUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function normalizedUrl(value) {
  return new URL(value).href;
}

function isImageContentType(value) {
  return typeof value === 'string' && value.toLowerCase().startsWith('image/');
}

function decodeHtmlUrl(value) {
  return value.replace(/&amp;/gi, '&');
}

async function getRules() {
  const stored = await chrome.storage.local.get(RULES_KEY);
  if (!Array.isArray(stored[RULES_KEY])) {
    await chrome.storage.local.set({ [RULES_KEY]: DEFAULT_RULES });
    return DEFAULT_RULES;
  }

  // Merge any new default preset rules into existing storage if missing
  const currentRules = stored[RULES_KEY];
  const existingIds = new Set(currentRules.map((rule) => rule.id));
  let modified = false;

  for (const defaultRule of DEFAULT_RULES) {
    if (!existingIds.has(defaultRule.id)) {
      currentRules.push(defaultRule);
      existingIds.add(defaultRule.id);
      modified = true;
    }
  }

  if (modified) {
    await chrome.storage.local.set({ [RULES_KEY]: currentRules });
  }

  return currentRules;
}

async function saveRules(rules) {
  await chrome.storage.local.set({ [RULES_KEY]: rules });
}

function applyUrlRules(rawUrl, rules = []) {
  let url = rawUrl;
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
          // If malformed URI sequence, keep as is
        }
      }
    } catch {
      // Ignore invalid regex patterns and continue with remaining rules
    }
  }
  return url;
}

async function getHistory() {
  const stored = await chrome.storage.local.get(HISTORY_KEY);
  return Array.isArray(stored[HISTORY_KEY]) ? stored[HISTORY_KEY] : [];
}

async function saveHistory(history) {
  const capped = history.slice(0, 2000);
  await chrome.storage.local.set({ [HISTORY_KEY]: capped });
}

async function generateThumbnailFromUrl(url) {
  if (!url || typeof url !== 'string') return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(url, {
      redirect: 'follow',
      credentials: 'omit',
      signal: controller.signal
    });
    clearTimeout(timer);

    if (!response.ok) return null;
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.toLowerCase().startsWith('image/')) return null;

    const blob = await response.blob();
    if (typeof createImageBitmap !== 'function' || typeof OffscreenCanvas !== 'function') {
      return null;
    }

    const bitmap = await createImageBitmap(blob);
    const maxWidth = 96;
    const maxHeight = 72;
    let width = bitmap.width;
    let height = bitmap.height;

    if (width <= 0 || height <= 0) {
      bitmap.close?.();
      return null;
    }

    if (width > maxWidth || height > maxHeight) {
      const ratio = Math.min(maxWidth / width, maxHeight / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const thumbBlob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.65 });
    const buffer = await thumbBlob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunk = 8192;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return `data:image/jpeg;base64,${btoa(binary)}`;
  } catch {
    return null;
  }
}

async function addToHistory(entry) {
  const history = await getHistory();
  history.unshift(entry);
  await saveHistory(history);
  return history;
}

async function addBatchToHistory(entries) {
  const history = await getHistory();
  const existingIds = new Set(history.map((item) => item.id));
  const newItems = entries.filter((item) => !existingIds.has(item.id));
  const updated = [...newItems, ...history];
  await saveHistory(updated);
  return updated;
}

async function resolveArtveeStandardDownload(url) {
  const parsed = new URL(url);
  if (parsed.hostname !== 'artvee.com' || !parsed.pathname.startsWith('/dl/')) {
    return { url };
  }

  try {
    const response = await fetch(url, { redirect: 'follow', credentials: 'omit' });
    if (!response.ok) return { error: `Artvee artwork page returned HTTP ${response.status}.` };
    const page = await response.text();
    const match = page.match(/https?:\/\/[^"'\s<]+\/sdl\/[^"'\s<]+/i);
    if (!match) return { error: 'Artvee did not provide a public Standard download link for this artwork.' };
    return { url: decodeHtmlUrl(match[0]) };
  } catch (error) {
    return { error: `Could not retrieve the Artvee Standard download: ${error instanceof Error ? error.message : 'network request failed'}` };
  }
}

async function resolveNyplItemUrl(url) {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.includes('digitalcollections.nypl.org') || !parsed.pathname.includes('/items/')) {
      return { url };
    }
    const match = parsed.pathname.match(/\/items\/([a-f0-9-]+)/i);
    if (!match) return { url };

    const uuid = match[1];
    const canvasParam = parsed.searchParams.get('canvasIndex');
    const canvasIndex = canvasParam ? parseInt(canvasParam, 10) : 0;

    const manifestUrl = `https://api-collections.nypl.org/manifests/${uuid}`;
    const response = await fetch(manifestUrl, { redirect: 'follow', credentials: 'omit' });
    if (!response.ok) return { error: `NYPL Manifest returned HTTP ${response.status}.` };

    const manifest = await response.json();
    const items = manifest.items || [];
    const canvas = items[canvasIndex] || items[0];
    if (!canvas) return { error: 'No image canvas found in NYPL manifest.' };

    let imageId = null;
    try {
      const serviceId = canvas.items[0].items[0].body.service[0].id || '';
      const idMatch = serviceId.match(/\/(\d+)$/);
      if (idMatch) imageId = idMatch[1];
    } catch {}

    if (!imageId && canvas.id) {
      const idMatch = canvas.id.match(/\/(\d+)\//);
      if (idMatch) imageId = idMatch[1];
    }

    if (imageId) {
      return { url: `https://images.nypl.org/index.php?id=${imageId}&t=w` };
    }

    if (canvas.id && canvas.id.startsWith('http')) {
      return { url: canvas.id };
    }

    return { error: 'Could not extract direct image URL from NYPL manifest.' };
  } catch (error) {
    return { error: `NYPL resolution failed: ${error instanceof Error ? error.message : String(error)}` };
  }
}

async function inspectImageUrl(url) {
  const artveeResolved = await resolveArtveeStandardDownload(url);
  if (artveeResolved.error) return { status: 'failed', error: artveeResolved.error };
  url = artveeResolved.url;

  const nyplResolved = await resolveNyplItemUrl(url);
  if (nyplResolved.error) return { status: 'failed', error: nyplResolved.error };
  url = nyplResolved.url;
  let response;
  try {
    response = await fetch(url, { method: 'HEAD', redirect: 'follow', credentials: 'omit' });
  } catch {
    response = null;
  }

  // Some image hosts reject HEAD requests, so confirm with a streamed GET instead.
  if (!response?.ok || !isImageContentType(response.headers.get('content-type'))) {
    try {
      response = await fetch(url, { method: 'GET', redirect: 'follow', credentials: 'omit' });
    } catch (error) {
      return { status: 'failed', error: `Unavailable: ${error instanceof Error ? error.message : 'network request failed'}` };
    }
  }

  const contentType = response.headers.get('content-type') || '';
  if (!response.ok) {
    return { status: 'failed', error: `Unavailable: server returned HTTP ${response.status}.` };
  }
  if (!isImageContentType(contentType)) {
    return { status: 'failed', error: `Not an image: server returned ${contentType || 'an unknown content type'}.` };
  }

  // No image data is retained during validation; the normal download happens later.
  await response.body?.cancel();
  return { status: 'queued', url: response.url || url, contentType, error: null };
}

function filenameFor(url, index) {
  const parsed = new URL(url);
  const rawName = decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop() || '');
  const safeName = rawName
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  return safeName || `image-${String(index + 1).padStart(3, '0')}`;
}

async function getQueue() {
  const stored = await chrome.storage.local.get(QUEUE_KEY);
  return Array.isArray(stored[QUEUE_KEY]) ? stored[QUEUE_KEY] : [];
}

async function saveQueue(queue) {
  await chrome.storage.local.set({ [QUEUE_KEY]: queue });
}

async function openQueue() {
  const url = chrome.runtime.getURL('queue.html');
  const tabs = await chrome.tabs.query({ url });
  if (tabs[0]?.id) {
    await chrome.tabs.update(tabs[0].id, { active: true });
    return;
  }
  await chrome.tabs.create({ url });
}

async function addUrls(urls, sourcePage = '') {
  const queue = await getQueue();
  const rules = await getRules();
  const known = new Set(queue.map((item) => item.url));
  let added = 0;
  let skipped = 0;
  let failed = 0;

  for (const rawValue of urls) {
    const cleanValue = typeof rawValue === 'string' ? rawValue.replace(/\\\//g, '/').trim() : '';
    if (!isSupportedUrl(cleanValue)) {
      skipped += 1;
      continue;
    }

    const originalUrl = normalizedUrl(cleanValue);
    const transformedUrl = applyUrlRules(originalUrl, rules);
    const targetUrl = transformedUrl;

    if (known.has(targetUrl) || known.has(originalUrl)) {
      skipped += 1;
      continue;
    }

    let inspection = await inspectImageUrl(targetUrl);
    let finalUrl = targetUrl;
    let wasRewritten = transformedUrl !== originalUrl;

    // Fallback: if the rewritten URL was not available, test the original URL before failing
    if (inspection.status === 'failed' && wasRewritten) {
      const fallbackInspection = await inspectImageUrl(originalUrl);
      if (fallbackInspection.status === 'queued') {
        inspection = fallbackInspection;
        finalUrl = originalUrl;
        wasRewritten = false;
      }
    }

    queue.push({
      id: crypto.randomUUID(),
      url: inspection.url || finalUrl,
      originalUrl: wasRewritten ? originalUrl : null,
      sourcePage,
      addedAt: new Date().toISOString(),
      status: inspection.status,
      contentType: inspection.contentType || null,
      downloadId: null,
      error: inspection.error,
      wasRewritten
    });
    known.add(originalUrl);
    known.add(finalUrl);
    if (inspection.url) known.add(inspection.url);
    added += 1;
    if (inspection.status === 'failed') failed += 1;
  }

  await saveQueue(queue);
  return { queue, added, skipped, failed };
}

async function updateItem(id, update) {
  const queue = await getQueue();
  const item = queue.find((entry) => entry.id === id);
  if (!item) {
    throw new Error('The queued image no longer exists.');
  }
  if (item.status !== 'queued' && !update.status) {
    throw new Error(item.error || 'This URL is not available for download.');
  }
  Object.assign(item, update);
  await saveQueue(queue);
  return item;
}

async function downloadItem(id) {
  const queue = await getQueue();
  const item = queue.find((entry) => entry.id === id);
  if (!item) {
    throw new Error('The queued image no longer exists.');
  }

  const queuedIndex = queue.findIndex((entry) => entry.id === id);
  await updateItem(id, { status: 'downloading', error: null });
  try {
    const downloadId = await chrome.downloads.download({
      url: item.url,
      filename: `${DOWNLOAD_FOLDER}/${filenameFor(item.url, queuedIndex)}`,
      conflictAction: 'uniquify',
      saveAs: false
    });
    return await updateItem(id, { downloadId });
  } catch (error) {
    await updateItem(id, { status: 'failed', error: error instanceof Error ? error.message : String(error) });
    throw error;
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'gazillions-add-image',
      title: 'Add Image to Gazillions',
      contexts: ['image']
    });
    chrome.contextMenus.create({
      id: 'gazillions-add-link',
      title: 'Add to Gazillions',
      contexts: ['link']
    });
    chrome.contextMenus.create({
      id: 'gazillions-add-page-image',
      title: 'Add Page Image to Gazillions',
      contexts: ['page']
    });
  });
});

chrome.action.onClicked.addListener(() => {
  void openQueue();
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const pageTarget = tab?.id ? pageTargetsByTabId.get(tab.id) : null;
  const url = info.menuItemId === 'gazillions-add-image'
    ? (pageTarget?.imageUrl || info.srcUrl)
    : info.menuItemId === 'gazillions-add-link'
      ? info.linkUrl
      : pageTarget?.artveePageUrl || pageTarget?.nyplPageUrl || pageTarget?.imageUrl || pageTarget?.linkUrl || pageTarget?.pageImageUrl;
  if (!['gazillions-add-image', 'gazillions-add-link', 'gazillions-add-page-image'].includes(info.menuItemId) || !url) return;
  void addUrls([url], tab?.url || '');
});

chrome.downloads.onChanged.addListener((delta) => {
  if (!delta.state?.current) return;
  void (async () => {
    const queue = await getQueue();
    const item = queue.find((entry) => entry.downloadId === delta.id);
    if (!item) return;
    if (delta.state.current === 'complete') {
      item.status = 'downloaded';
      item.error = null;

      let resolvedFilename = filenameFor(item.url, queue.indexOf(item));
      let fileSize = null;
      try {
        const [downloadInfo] = await chrome.downloads.search({ id: delta.id });
        if (downloadInfo?.filename) {
          resolvedFilename = downloadInfo.filename.split(/[\\/]/).pop() || resolvedFilename;
        }
        if (downloadInfo?.fileSize) {
          fileSize = downloadInfo.fileSize;
        }
      } catch {
        // Fallback to computed name
      }

      let thumbnail = null;
      try {
        thumbnail = await generateThumbnailFromUrl(item.url);
      } catch {
        // Fallback
      }

      await addToHistory({
        id: crypto.randomUUID(),
        url: item.url,
        originalUrl: item.originalUrl || item.url,
        filename: resolvedFilename,
        sourcePage: item.sourcePage || '',
        downloadedAt: new Date().toISOString(),
        downloadType: 'individual',
        zipFilename: null,
        fileSize,
        contentType: item.contentType || null,
        thumbnail: thumbnail || null
      });
    } else if (delta.state.current === 'interrupted') {
      item.status = 'failed';
      item.error = 'Chrome interrupted the download.';
    }
    await saveQueue(queue);
  })();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'page:context-target') {
    if (_sender.tab?.id) {
      pageTargetsByTabId.set(_sender.tab.id, message.target || {});
    }
    sendResponse({ ok: true });
    return false;
  }

  const respond = (work) => {
    work.then((result) => sendResponse({ ok: true, result }))
      .catch((error) => sendResponse({ ok: false, error: error instanceof Error ? error.message : String(error) }));
    return true;
  };

  switch (message?.type) {
    case 'queue:get':
      return respond(getQueue());
    case 'queue:add':
      return respond(addUrls(message.urls || [], message.sourcePage || ''));
    case 'queue:remove':
      return respond((async () => {
        const queue = await getQueue();
        const next = queue.filter((item) => item.id !== message.id);
        await saveQueue(next);
        return next;
      })());
    case 'queue:clear':
      return respond((async () => {
        await saveQueue([]);
        return [];
      })());
    case 'queue:download':
      return respond(downloadItem(message.id));
    case 'queue:open':
      return respond(openQueue());

    case 'history:get':
      return respond(getHistory());
    case 'history:add':
      return respond(addToHistory(message.entry));
    case 'history:add-batch':
      return respond(addBatchToHistory(message.entries || []));
    case 'history:update-thumbnail':
      return respond((async () => {
        const history = await getHistory();
        const item = history.find((entry) => entry.id === message.id);
        if (item && message.thumbnail) {
          item.thumbnail = message.thumbnail;
          await saveHistory(history);
        }
        return item;
      })());
    case 'history:request-thumbnail':
      return respond((async () => {
        const history = await getHistory();
        const item = history.find((entry) => entry.id === message.id);
        if (!item) return { thumbnail: null };
        if (item.thumbnail) return { thumbnail: item.thumbnail };

        const thumbnail = await generateThumbnailFromUrl(item.url);
        if (thumbnail) {
          item.thumbnail = thumbnail;
          await saveHistory(history);
        }
        return { thumbnail };
      })());
    case 'history:backfill-thumbnails':
      return respond((async () => {
        const history = await getHistory();
        let updatedCount = 0;
        const missing = history.filter((entry) => !entry.thumbnail).slice(0, 30);
        for (const entry of missing) {
          try {
            const thumb = await generateThumbnailFromUrl(entry.url);
            if (thumb) {
              entry.thumbnail = thumb;
              updatedCount += 1;
            }
          } catch {}
        }
        if (updatedCount > 0) {
          await saveHistory(history);
        }
        return { updatedCount, remaining: history.filter((e) => !e.thumbnail).length };
      })());
    case 'history:remove':
      return respond((async () => {
        const history = await getHistory();
        const idsToRemove = new Set(Array.isArray(message.ids) ? message.ids : [message.id]);
        const next = history.filter((item) => !idsToRemove.has(item.id));
        await saveHistory(next);
        return next;
      })());
    case 'history:clear':
      return respond((async () => {
        await saveHistory([]);
        return [];
      })());

    case 'rules:get':
      return respond(getRules());
    case 'rules:save':
      return respond((async () => {
        await saveRules(message.rules || []);
        return message.rules || [];
      })());
    case 'rules:reset':
      return respond((async () => {
        await saveRules(DEFAULT_RULES);
        return DEFAULT_RULES;
      })());
    case 'rules:apply-queue':
      return respond((async () => {
        const queue = await getQueue();
        const rules = await getRules();
        let changedCount = 0;
        for (const item of queue) {
          if (item.status === 'downloaded' || item.status === 'downloading') continue;
          const currentUrl = item.url;
          const newUrl = applyUrlRules(currentUrl, rules);
          if (newUrl !== currentUrl) {
            const inspection = await inspectImageUrl(newUrl);
            if (inspection.status === 'queued') {
              item.url = inspection.url || newUrl;
              item.contentType = inspection.contentType || item.contentType;
              item.error = null;
              item.status = 'queued';
              item.wasRewritten = true;
              changedCount += 1;
            }
          }
        }
        await saveQueue(queue);
        return { queue, changedCount };
      })());

    default:
      return false;
  }
});
