function bestUrlFromSrcset(srcset) {
  if (!srcset || typeof srcset !== 'string') return '';
  const candidates = srcset.split(',').map((part) => {
    const trimmed = part.trim();
    const match = trimmed.match(/^(\S+)(?:\s+(\d+)w)?/);
    if (!match) return null;
    return {
      url: match[1],
      width: match[2] ? parseInt(match[2], 10) : 0
    };
  }).filter(Boolean);

  if (!candidates.length) return '';
  candidates.sort((a, b) => b.width - a.width);
  return candidates[0].url;
}

function usableImageUrl(image) {
  if (!image) return '';

  const picture = image.closest('picture');
  if (picture) {
    const sources = Array.from(picture.querySelectorAll('source'));
    for (const source of sources) {
      const best = bestUrlFromSrcset(source.getAttribute('srcset') || source.srcset);
      if (best && /^https?:/i.test(best)) return best;
    }
  }

  const fromSrcset = bestUrlFromSrcset(image.getAttribute('srcset') || image.srcset);
  if (fromSrcset && /^https?:/i.test(fromSrcset)) return fromSrcset;

  const dataAttrs = ['data-full-url', 'data-original', 'data-highres', 'data-src', 'data-lazy-src', 'data-large-file'];
  for (const attr of dataAttrs) {
    const val = image.getAttribute(attr);
    if (val && /^https?:/i.test(val)) return val;
  }

  const url = image.currentSrc || image.src || '';
  return /^https?:/i.test(url) ? url : '';
}

function backgroundImageUrl(element) {
  if (!element || !(element instanceof Element)) return '';
  try {
    const style = window.getComputedStyle(element);
    const bg = style.backgroundImage || '';
    const match = bg.match(/url\((['"]?)(https?:[^'"]+)\1\)/i);
    return match ? match[2] : '';
  } catch {
    return '';
  }
}

function pageImageUrl() {
  const candidates = Array.from(document.images)
    .map((image) => {
      const rect = image.getBoundingClientRect();
      return { url: usableImageUrl(image), area: rect.width * rect.height };
    })
    .filter((image) => image.url && image.area >= 10_000)
    .sort((left, right) => right.area - left.area);
  return candidates[0]?.url || '';
}

function artveePageUrl(target) {
  if (location.hostname !== 'artvee.com' || !target?.closest('.sdl')) return '';
  const image = document.querySelector('.product-quick-view .wp-post-image, .product-image-wrap .wp-post-image');
  const match = usableImageUrl(image).match(/\/(?:sftb|ft)\/([^/.]+)\.jpg(?:\?|$)/i);
  if (!match) return '';
  const artwork = Array.from(document.querySelectorAll('[data-url][data-sk]'))
    .find((element) => element.dataset.sk?.includes(match[1]));
  return artwork?.dataset.url ? new URL(artwork.dataset.url, location.origin).href : '';
}

function nyplPageUrl(target) {
  if (!location.hostname.includes('digitalcollections.nypl.org')) return '';
  const thumbImg = target?.closest('.thumbnail, [class*="thumb"], li, div')?.querySelector('img[src*="iiif.nypl.org"]') ||
    document.querySelector('.thumbnail.selected img, [aria-selected="true"] img, img[src*="iiif.nypl.org"]');
  if (thumbImg && thumbImg.src) {
    const idMatch = thumbImg.src.match(/\/(\d+)\//);
    if (idMatch) {
      return `https://images.nypl.org/index.php?id=${idMatch[1]}&t=w`;
    }
  }
  if (location.pathname.includes('/items/')) {
    return location.href;
  }
  return '';
}

document.addEventListener('contextmenu', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  const image = target?.closest('img') || target?.querySelector('img') || target?.closest('picture, figure, div, a')?.querySelector('img');
  const link = target?.closest('a[href]');
  const bgUrl = backgroundImageUrl(target);

  void chrome.runtime.sendMessage({
    type: 'page:context-target',
    target: {
      imageUrl: usableImageUrl(image) || bgUrl,
      linkUrl: link?.href || '',
      artveePageUrl: artveePageUrl(target),
      nyplPageUrl: nyplPageUrl(target),
      pageImageUrl: pageImageUrl()
    }
  });
}, true);
