# Gazillions

Local Chrome/Edge extension for collecting direct image URLs, automatically transforming URL patterns (such as upgrading NYT thumbnails to superJumbo or stripping TIME dimension suffixes), maintaining a persistent download history, and downloading in reviewed batches or ZIP archives.

## Install or Reload for Testing

1. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge.
2. Enable **Developer mode**.
3. If Gazillions is already loaded, click the **Reload** (circular arrow) button on the Gazillions card.
4. If loading for the first time, choose **Load unpacked** and select this `apps/gazillions` folder.
5. Pin **Gazillions** to your browser toolbar for quick access to your queue, history, and URL rules.

## What's New in v0.2.0

### 1. Download History
- **Persistent Log:** Every image downloaded (either individually or in a ZIP archive) is saved to a permanent local history list.
- **Queue Separation:** Clearing the active queue no longer loses your record of what was downloaded.
- **Configurable Pagination (50 / 100 / 200):** Easily browse large histories without page lag. Choose between 50, 100, or 200 items per page with top and bottom navigation bars. Your page-size preference is automatically remembered.
- **Smart Lightweight Thumbnails:** Never re-downloads multi-megabyte full-size images just to show history previews. Uses ultra-compact ~1.5 KB local snapshots created at download time, smart derived CDN thumbnail URLs for NYT, NYPL, and Next.js, progressive canvas caching, and browser `loading="lazy"`.
- **Instant Live Search & Domain Filter:** Real-time 60fps search across filenames, full URLs, source pages, and domains without IPC re-fetching lag. Includes a quick clear button (`×`) and live matched result counts.
- **Domain Filter Dropdown & Clickable Pills:** A dedicated Domain selector dynamically populates with every host domain recorded in your history, complete with item counts (e.g. `static01.nyt.com (42)`). Each history item also carries a clickable domain pill that instantly filters the list down to that domain. Supports inline `domain:example.com` or `site:example.com` queries in the search box as well.
- **One-Click Re-Queue:** Re-add single images or selected batches back into your active queue with a single click.
- **Export & Backup:** Export your entire history to CSV or JSON for archiving and external workflows.

### 2. URL Rewrite Rules (NYT, TIME & Custom Transformations)
- **Automatic String Replacement:** When images are added from a webpage or pasted into the queue, Gazillions automatically detects configured strings or patterns and rewrites them to the version you want.
- **Built-in Presets:**
  - **New York Times:** Automatically transforms `articleLarge`, `videoLarge`, `popup`, and `threeByTwoSmallAt2X` into full-resolution `superJumbo`.
  - **TIME & WordPress:** Strips dimension suffixes like `-1024x683` or `-300x200` to resolve the original uncropped full-size image.
  - **TIME Next.js Optimization:** Rewrites Next.js image widths (`w=...` like `w=640` or `w=750`) to `w=1080` while preserving `q` untouched.
  - **Query Quality Upgrade:** Automatically converts `quality=75` to `quality=100` for maximum CDN fidelity.
  - **Format Conversion:** Converts `&auto=avif` to `&auto=jpeg` to download versatile JPEG images instead of AVIF.
- **Smart Fallback:** If a rewritten URL returns an HTTP 404 (for instance, if a rare asset does not have a `superJumbo` size), Gazillions automatically tests and falls back to the original URL so the image remains available.
- **Embedded JSON & Text Extraction:** Many sites (including NYT and TIME) serve image URLs inside JSON objects or responsive `srcset` markup. You can now paste raw JSON or messy text directly into Gazillions—it automatically cleans escaped slashes (`\/`), extracts the image URLs, and applies your rewrite rules.
- **Interactive Rule Tester:** Test any URL live inside the "URL Rules" tab to see exactly how your active rules transform it.
- **Custom Rules:** Add your own plain-text or Regular Expression rules with optional domain restrictions at any time.

## Use

1. **Right-click an image** and choose **Add Image to Gazillions**, or right-click a direct link and choose **Add to Gazillions**. Gazillions inspects `srcset` and responsive sources to queue the highest-quality candidate without interrupting your browsing.
2. **Page Images:** Right-click gallery buttons or controls and choose **Add Page Image to Gazillions**.
3. **Artvee:** Right-click the green Standard **Download** button on Artvee to capture the high-res signed JPEG directly.
4. **NYPL Digital Collections:** Right-click anywhere inside the viewer frame and choose **Add Page Image to Gazillions**, or paste an NYPL item URL (`digitalcollections.nypl.org/items/{uuid}`). Gazillions resolves the underlying manifest and extracts the direct high-res JPEG (`images.nypl.org`).
5. **Paste URLs or JSON:** Open the collapsible **Add Direct URLs** accordion in the Queue view to paste URLs or JSON payloads containing image URLs.
6. **Review Queue:** Review image previews and statuses. Items transformed by URL rules show a subtle **Rewritten** badge.
7. **Download:** Click **Download individually** to save images into your browser `Downloads/Gazillions` folder, or select items and click **Download selected as ZIP**.
8. **Review History:** Switch to the **History** tab to inspect all past downloads with 50/100/200 pagination and lightweight thumbnails, copy URLs, re-queue files, or export your history log.

## Boundaries

- All queues, history logs, and rewrite rules are stored strictly in local browser extension storage (`chrome.storage.local`).
- Image bytes are processed locally and never sent to external servers or third-party proxies.
