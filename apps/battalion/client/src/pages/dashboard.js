import { publicDashboard, auth } from '../utils/api.js';
import { registerInterval, navigate, showToast } from '../main.js';
import { quotes } from '../utils/quotes.js';
import { openCentralAuth } from '../utils/authPopup.js';

let eventSource = null;
let triggerLionWalk = () => {};
let spawnTrailObjects = () => {};
let lastSeenActivityKey = localStorage.getItem('battalion_lion_last_activity') || '';
let lastSeenActionLogKey = localStorage.getItem('battalion_lion_last_action_log') || '';
let lastSpawnedSignature = '';
let lastSpawnedAt = 0;
const actionObjectsByKey = new Map();
const spriteAtlasMap = new Map();

function toObjectKey(label) {
  return String(label || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

const MOOD_META = {
  terrible:   { emoji: '😫', label: 'Terrible',   mod: '0.60× (-40% XP)', desc: 'Total rock bottom.' },
  miserable:  { emoji: '😢', label: 'Miserable',  mod: '0.70× (-30% XP)', desc: 'Highly uncomfortable and suffering.' },
  bad:        { emoji: '🙁', label: 'Bad',        mod: '0.80× (-20% XP)', desc: 'Plainly negative and down.' },
  unpleasant: { emoji: '😒', label: 'Unpleasant', mod: '0.90× (-10% XP)', desc: 'Slightly off and unhappy.' },
  okay:       { emoji: '😐', label: 'Okay',       mod: '1.00× (+0% XP)',  desc: 'The flat, neutral middle.' },
  fine:       { emoji: '🙂', label: 'Fine',       mod: '1.05× (+5% XP)',  desc: 'A little bit good.' },
  good:       { emoji: '😊', label: 'Good',       mod: '1.10× (+10% XP)', desc: 'Pleasing and positive overall.' },
  great:      { emoji: '😁', label: 'Great',      mod: '1.20× (+20% XP)', desc: 'High energy and smiling.' },
  excellent:  { emoji: '🤩', label: 'Excellent',  mod: '1.30× (+30% XP)', desc: 'Wonderfully happy and bright.' },
  fantastic:  { emoji: '🥳', label: 'Fantastic',  mod: '1.40× (+40% XP)', desc: 'Absolute peak top form.' }
};

export async function renderDashboard(container) {
  container.innerHTML = `
    <div class="dashboard">
      <div class="dash-status">
        <span class="dash-status__live dash-tip dash-tip--left" tabindex="0" data-tip="Live updates: streams new actions, emotions, quests, and habits in real time."><span class="dash-status__dot"></span> Live</span>
        <span class="dash-status__updated" id="last-updated">Loading...</span>
        <a href="https://jeffersonwm.com" class="btn btn--ghost btn--sm" style="text-decoration:none; margin-right:4px;">← jeffersonwm.com</a>
        <button class="btn btn--ghost btn--sm" id="btn-dash-refresh">↻ Refresh</button>
        <div id="dash-auth-link" style="margin-left:auto;">
          <a href="#login" class="btn btn--ghost btn--sm" style="text-decoration:none;">Sign In →</a>
        </div>
      </div>

      <div class="dash-lion-banner" id="dash-lion-banner">
        <canvas class="dash-lion-canvas" id="dash-lion-canvas" width="960" height="115" title="Lion companion — walks forward whenever an action, emotion, quest, or habit is logged (click to preview a stride)"></canvas>
      </div>

      <div class="dash-header" id="dash-header">
        <!-- Player name, level, title -->
      </div>

      <div class="dash-quote" id="dash-quote">
        <!-- Quote placeholder -->
      </div>

      <div class="dash-bars" id="dash-bars">
        <!-- HP and XP bars -->
      </div>
      <div class="dash-inline-stats" id="dash-inline">
        <!-- Gold, mood, tasks completed today -->
      </div>

      <div class="dash-stats" id="dash-stats">
        <!-- 8 stat cards -->
      </div>

      <div class="dash-feed-header">
        <h2>Activity Feed</h2>
      </div>
      <div class="dash-feed" id="dash-feed">
        <!-- Activity items -->
      </div>
    </div>
  `;

  initLionBanner();

  // Initial load
  await loadDashboard(true);

  // SSE connection for real-time updates
  connectSSE();

  // Fallback: poll every 5 minutes
  const pollId = setInterval(() => loadDashboard(false), 5 * 60 * 1000);
  registerInterval(pollId);

  // Refresh button
  document.getElementById('btn-dash-refresh')?.addEventListener('click', () => {
    renderQuote();
    loadDashboard(false);
  });
}

function initLionBanner() {
  const banner = document.getElementById('dash-lion-banner');
  const canvas = document.getElementById('dash-lion-canvas');
  if (!banner || !canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const FRAME_COUNT = 5;
  const WALK_SPEED = 72; // px/sec along trail
  const STRIDE_PX = 20;  // trail distance per animation frame
  const SPRITE_SIZE = 48;

  const baseUrl = import.meta.env.BASE_URL || '/';
  const bgImg = new Image();
  const spriteImg = new Image();
  const atlasImg = new Image();
  bgImg.src = `${baseUrl}images/banner/lion-forest-bg.png?v=wide2`;
  spriteImg.src = `${baseUrl}images/banner/lion-walk-sprite.png`;
  atlasImg.src = `${baseUrl}images/banner/action-objects-atlas.png?v=48px`;

  fetch(`${baseUrl}images/banner/action-objects-atlas.json?v=48px`)
    .then(r => (r.ok ? r.json() : null))
    .then(meta => {
      if (meta && meta.sprites) {
        Object.entries(meta.sprites).forEach(([k, v]) => {
          spriteAtlasMap.set(k, {
            object_key: k,
            label: v.label || k.replace(/_/g, ' '),
            sprite_x: v.x,
            sprite_y: v.y,
            sprite_w: v.w || SPRITE_SIZE,
            sprite_h: v.h || SPRITE_SIZE
          });
        });
        drawScene(animRunning);
      }
    })
    .catch(() => {});

  let W = 960;
  let H = 130;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let scrollX = Number(localStorage.getItem('battalion_lion_scroll_x')) || 0;
  let walkRemaining = 0;
  let animRunning = false;
  let lastTs = 0;
  let lastPickedKey = '';
  let lionGlowUntil = 0;
  let magicParticles = [];
  let trailObjects = [];
  try {
    const savedTrail = JSON.parse(localStorage.getItem('battalion_lion_trail_objects') || '[]');
    if (Array.isArray(savedTrail)) {
      trailObjects = savedTrail
        .filter(it => it && typeof it.worldX === 'number' && it.object_key && !it.collectedAt)
        .map(it => ({
          ...it,
          pathRatio: typeof it.pathRatio === 'number' ? it.pathRatio : 0.76
        }));
    }
  } catch { trailObjects = []; }

  function saveTrailObjects() {
    try {
      const active = trailObjects.filter(it => !it.collectedAt).slice(-30);
      localStorage.setItem('battalion_lion_trail_objects', JSON.stringify(active));
    } catch {}
  }

  function spawnMagicBurst(cx, cy, count = 10) {
    const palette = ['#ffe066', '#fff5b8', '#67e8f9', '#fbbf24'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 18 + Math.random() * 38;
      magicParticles.push({
        x: cx + (Math.random() - 0.5) * 14,
        y: cy + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 22,
        size: Math.random() < 0.45 ? 3 : 2,
        color: palette[i % palette.length],
        bornAt: performance.now(),
        lifeMs: 420 + Math.random() * 340
      });
    }
  }

  function syncCanvasSize() {
    const rect = banner.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    W = Math.round(rect.width);
    H = Math.round(rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  }

  function drawScene(isWalking, nowTs = performance.now()) {
    if (!canvas.isConnected) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);

    if (bgImg.complete && bgImg.naturalWidth > 0) {
      const tileW = Math.max(1, Math.round(bgImg.naturalWidth * (H / bgImg.naturalHeight)));
      const offset = ((scrollX % tileW) + tileW) % tileW;
      let x = -offset;
      while (x < W) {
        ctx.drawImage(bgImg, x, 0, tileW, H);
        x += tileW;
      }
    } else {
      ctx.fillStyle = '#1e2920';
      ctx.fillRect(0, 0, W, H);
    }

    const drawSize = Math.max(36, Math.min(48, Math.round(H * 0.36)));
    const lionGroundY = Math.round(H * 0.79);
    const hasLionSprite = spriteImg.complete && spriteImg.naturalWidth > 0;
    const fw = hasLionSprite ? spriteImg.naturalWidth / FRAME_COUNT : 72;
    const fh = hasLionSprite ? spriteImg.naturalHeight : 43;
    const lionH = Math.round(H * 0.68);
    const lionW = Math.round(fw * (lionH / fh));
    const lx = Math.max(20, Math.min(84, Math.round(W * 0.045)));
    const ly = lionGroundY - lionH;
    const lionHitLeft = lx + lionW * 0.16;
    const lionHitRight = lx + lionW * 0.88;

    let needsAnimFrame = nowTs < lionGlowUntil || magicParticles.length > 0;
    const drawQueue = [];
    let collectedAny = false;

    if (atlasImg.complete && atlasImg.naturalWidth > 0 && trailObjects.length > 0) {
      for (const item of trailObjects) {
        const screenX = item.worldX - scrollX;
        if (screenX < -drawSize - 16 || screenX > W + drawSize + 24) continue;
        const meta = spriteAtlasMap.get(item.object_key);
        if (!meta || meta.sprite_x == null || meta.sprite_y == null) continue;

        const sw = meta.sprite_w || SPRITE_SIZE;
        const sh = meta.sprite_h || SPRITE_SIZE;
        const ratio = typeof item.pathRatio === 'number' ? item.pathRatio : 0.76;
        const footY = Math.round(H * ratio);

        // Trigger magic powerup glow when lion intersects an object on the trail
        const objLeft = screenX + drawSize * 0.15;
        const objRight = screenX + drawSize * 0.85;
        if (!item.collectedAt && isWalking && objRight >= lionHitLeft && objLeft <= lionHitRight) {
          item.collectedAt = nowTs;
          lionGlowUntil = Math.max(lionGlowUntil, nowTs + 1500);
          collectedAny = true;
          needsAnimFrame = true;
          spawnMagicBurst(screenX + drawSize * 0.5, footY - drawSize * 0.5, 12);
          spawnMagicBurst(lx + lionW * 0.55, ly + lionH * 0.5, 8);
        }

        let collectAlpha = 1;
        let liftY = 0;
        if (item.collectedAt) {
          const ct = Math.min(1, (nowTs - item.collectedAt) / 340);
          if (ct >= 1) continue;
          needsAnimFrame = true;
          collectAlpha = 1 - ct;
          liftY = Math.round(ct * 14);
        }

        const ageMs = item.spawnedAt ? Math.max(0, nowTs - item.spawnedAt) : 1000;
        const popT = Math.min(1, ageMs / 280);
        if (popT < 1) needsAnimFrame = true;
        const bounceY = Math.round(Math.sin(popT * Math.PI) * 8);
        const dx = Math.round(screenX);
        const dy = Math.round(footY - drawSize - bounceY - liftY);

        drawQueue.push({
          footY,
          draw: () => {
            ctx.save();
            ctx.globalAlpha = collectAlpha;
            ctx.fillStyle = 'rgba(20, 14, 8, 0.30)';
            ctx.beginPath();
            ctx.ellipse(dx + drawSize * 0.5, footY - 2, drawSize * 0.36, Math.max(2.5, Math.round(H * 0.025)), 0, 0, Math.PI * 2);
            ctx.fill();

            if (item.collectedAt) {
              ctx.shadowColor = 'rgba(255, 224, 102, 0.95)';
              ctx.shadowBlur = 10;
            }
            ctx.drawImage(
              atlasImg,
              meta.sprite_x, meta.sprite_y, sw, sh,
              dx, dy, drawSize, drawSize
            );
            ctx.restore();
          }
        });
      }
    }

    if (collectedAny) {
      trailObjects = trailObjects.filter(it => !it.collectedAt || (nowTs - it.collectedAt) < 340);
      saveTrailObjects();
    }

    if (hasLionSprite) {
      drawQueue.push({
        footY: lionGroundY,
        draw: () => {
          const isGlowing = nowTs < lionGlowUntil;
          const glowRem = isGlowing ? Math.max(0, (lionGlowUntil - nowTs) / 1500) : 0;
          const pulse = isGlowing ? (0.5 + 0.5 * Math.sin(nowTs * 0.024)) : 0;

          ctx.save();
          ctx.fillStyle = isGlowing ? 'rgba(255, 220, 95, 0.38)' : 'rgba(20, 14, 8, 0.34)';
          ctx.beginPath();
          ctx.ellipse(lx + lionW * 0.5, ly + lionH - 3, lionW * 0.38, Math.max(3, Math.round(H * 0.032)), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          const frameIdx = isWalking
            ? Math.floor(scrollX / STRIDE_PX) % FRAME_COUNT
            : 0;

          if (isGlowing) {
            ctx.save();
            ctx.shadowColor = pulse > 0.45 ? 'rgba(255, 222, 89, 0.95)' : 'rgba(103, 232, 249, 0.95)';
            ctx.shadowBlur = Math.round((10 + pulse * 12) * Math.min(1, glowRem * 2.2));
            ctx.drawImage(
              spriteImg,
              frameIdx * fw, 0, fw, fh,
              lx, ly, lionW, lionH
            );
            ctx.restore();

            // Additive magic shimmer directly over the lion sprite
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = (0.14 + 0.28 * pulse) * Math.min(1, glowRem * 2.0);
            ctx.drawImage(
              spriteImg,
              frameIdx * fw, 0, fw, fh,
              lx, ly, lionW, lionH
            );
            ctx.restore();

            // Orbiting retro power-up pixel stars around lion
            ctx.save();
            for (let s = 0; s < 6; s++) {
              const a = nowTs * 0.006 + (s * Math.PI) / 3;
              const sx = Math.round(lx + lionW * 0.5 + Math.cos(a) * (lionW * 0.44));
              const sy = Math.round(ly + lionH * 0.48 + Math.sin(a * 1.4) * (lionH * 0.38));
              ctx.fillStyle = s % 2 === 0 ? '#ffe066' : '#67e8f9';
              ctx.globalAlpha = Math.min(1, glowRem * 2.2) * (0.55 + 0.45 * Math.sin(nowTs * 0.03 + s));
              ctx.fillRect(sx, sy, 3, 3);
            }
            ctx.restore();
          } else {
            ctx.drawImage(
              spriteImg,
              frameIdx * fw, 0, fw, fh,
              lx, ly, lionW, lionH
            );
          }
        }
      });
    }

    // Painter's algorithm: higher path items draw behind lion/lower items
    drawQueue.sort((a, b) => a.footY - b.footY);
    for (const entry of drawQueue) {
      entry.draw();
    }

    // Crisp floating magic sparkle pixels on pickup
    if (magicParticles.length > 0) {
      const nextParticles = [];
      ctx.save();
      for (const p of magicParticles) {
        const age = nowTs - p.bornAt;
        if (age >= p.lifeMs) continue;
        const t = age / p.lifeMs;
        const px = Math.round(p.x + p.vx * (age / 1000));
        const py = Math.round(p.y + p.vy * (age / 1000));
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, p.size, p.size);
        nextParticles.push(p);
      }
      ctx.restore();
      magicParticles = nextParticles;
      if (magicParticles.length > 0) needsAnimFrame = true;
    }

    return needsAnimFrame;
  }

  function stepAnimation(ts) {
    if (!canvas.isConnected) {
      animRunning = false;
      return;
    }
    if (!lastTs) lastTs = ts;
    const dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;

    let stillWalking = false;
    if (walkRemaining > 0.25) {
      // Smooth ease-out near the end of each walk burst
      const ease = Math.min(1, Math.max(0.32, walkRemaining / 28));
      const delta = Math.min(walkRemaining, WALK_SPEED * ease * dt);
      scrollX += delta;
      walkRemaining -= delta;
      stillWalking = true;
    } else {
      walkRemaining = 0;
      lastTs = 0;
      localStorage.setItem('battalion_lion_scroll_x', String(Math.round(scrollX)));
      trailObjects = trailObjects.filter(it => (!it.collectedAt || (ts - it.collectedAt) < 340) && (it.worldX - scrollX) > -100).slice(-30);
      saveTrailObjects();
    }

    const needsAnimFrame = drawScene(stillWalking, ts);
    if (stillWalking || needsAnimFrame) {
      requestAnimationFrame(stepAnimation);
    } else {
      animRunning = false;
    }
  }

  spawnTrailObjects = (rawObjects = [], opts = {}) => {
    if (!canvas.isConnected || !Array.isArray(rawObjects) || rawObjects.length === 0) return;
    const resolved = [];
    for (const item of rawObjects) {
      const key = typeof item === 'string'
        ? toObjectKey(item)
        : toObjectKey(item.object_key || item.label);
      if (!key) continue;
      const meta = spriteAtlasMap.get(key) || (typeof item === 'object' ? item : null);
      if (meta && meta.sprite_x != null && meta.sprite_y != null) {
        resolved.push({
          object_key: key,
          sprite_x: meta.sprite_x,
          sprite_y: meta.sprite_y,
          sprite_w: meta.sprite_w || SPRITE_SIZE,
          sprite_h: meta.sprite_h || SPRITE_SIZE
        });
      }
    }
    if (resolved.length === 0) return;

    // Pick 1 random associated sprite (avoid immediate repeat when multiple exist)
    const pool = resolved.length > 1
      ? resolved.filter(o => o.object_key !== lastPickedKey)
      : resolved;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    lastPickedKey = chosen.object_key;

    const nowTs = performance.now();
    const drawSize = Math.max(36, Math.min(48, Math.round(H * 0.36)));
    // Random vertical placement along the heightened dirt pathway (y = 59%..91% of banner height)
    const pathRatio = Number((0.59 + Math.random() * 0.32).toFixed(3));

    let worldX;
    if (typeof opts.worldXOverride === 'number') {
      worldX = Math.round(opts.worldXOverride);
    } else {
      // Spawn near the right edge so even a short 2-5 step walk scrolls it clearly onto the right side
      const minRightX = scrollX + W - Math.round(drawSize * 0.35) + Math.round(Math.random() * 18);
      const maxExistingX = trailObjects.reduce((m, it) => Math.max(m, it.worldX), -Infinity);
      worldX = (maxExistingX >= scrollX + W - drawSize * 1.2)
        ? Math.round(Math.max(minRightX, maxExistingX + drawSize * 1.15))
        : minRightX;
    }

    trailObjects.push({
      object_key: chosen.object_key,
      sprite_x: chosen.sprite_x,
      sprite_y: chosen.sprite_y,
      sprite_w: chosen.sprite_w,
      sprite_h: chosen.sprite_h,
      worldX,
      pathRatio,
      spawnedAt: opts.instant ? 0 : nowTs
    });

    trailObjects = trailObjects.filter(it => (it.worldX - scrollX) > -100).slice(-30);
    saveTrailObjects();
    if (!animRunning) {
      animRunning = true;
      lastTs = 0;
      requestAnimationFrame(stepAnimation);
    }
  };

  function getRandomWalkDistance() {
    const steps = 2 + Math.floor(Math.random() * 4); // 2 to 5 short steps
    return steps * STRIDE_PX + Math.round(Math.random() * 10);
  }

  triggerLionWalk = (distancePx) => {
    if (!canvas.isConnected) return;
    const stepDist = typeof distancePx === 'number' ? distancePx : getRandomWalkDistance();
    walkRemaining = Math.min(360, walkRemaining + stepDist);
    if (!animRunning) {
      animRunning = true;
      lastTs = 0;
      requestAnimationFrame(stepAnimation);
    }
  };

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      if (!canvas.isConnected) {
        ro.disconnect();
        return;
      }
      syncCanvasSize();
      drawScene(animRunning);
    });
    ro.observe(banner);
  }

  syncCanvasSize();
  bgImg.onload = () => drawScene(animRunning);
  spriteImg.onload = () => drawScene(animRunning);
  atlasImg.onload = () => drawScene(animRunning);
  drawScene(false);

  canvas.addEventListener('click', () => triggerLionWalk());
}

function registerActionObjectsFromDashboard(data) {
  if (!data) return;
  if (Array.isArray(data.objectsCatalog)) {
    for (const obj of data.objectsCatalog) {
      if (obj && obj.object_key && obj.sprite_x != null && obj.sprite_y != null) {
        spriteAtlasMap.set(obj.object_key, obj);
      }
    }
  }
  const collect = (rows, labelKey) => {
    if (!Array.isArray(rows)) return;
    for (const row of rows) {
      if (!row || !Array.isArray(row.objects) || row.objects.length === 0) continue;
      if (row.action_id) actionObjectsByKey.set(String(row.action_id).toLowerCase(), row.objects);
      const lbl = row[labelKey];
      if (lbl) actionObjectsByKey.set(String(lbl).trim().toLowerCase(), row.objects);
    }
  };
  collect(data.actions, 'label');
  collect(data.actionLog, 'action_label');
}

function resolveEventObjects(evt) {
  if (!evt) return [];
  if (Array.isArray(evt.objects) && evt.objects.length > 0) return evt.objects;
  if (evt.action_id && actionObjectsByKey.has(String(evt.action_id).toLowerCase())) {
    return actionObjectsByKey.get(String(evt.action_id).toLowerCase());
  }
  if (evt.action && actionObjectsByKey.has(String(evt.action).trim().toLowerCase())) {
    return actionObjectsByKey.get(String(evt.action).trim().toLowerCase());
  }
  return [];
}

let lastWalkTriggeredAt = 0;

function connectSSE() {
  if (eventSource) eventSource.close();
  try {
    const isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const sseBase = isDev ? '' : 'https://api-battalion.jeffersonwm.com';
    eventSource = new EventSource(`${sseBase}/api/events/stream`);
    eventSource.onmessage = (e) => {
      if (!document.getElementById('dash-lion-canvas')) {
        eventSource?.close();
        return;
      }
      try {
        const event = JSON.parse(e.data);
        if (event.type !== 'connected') {
          lastWalkTriggeredAt = Date.now();
          const objs = resolveEventObjects(event);
          if (objs.length > 0) {
            const sig = `${event.action_id || event.action || ''}|${objs.map(o => (typeof o === 'string' ? o : o.object_key)).join(',')}`;
            lastSpawnedSignature = sig;
            lastSpawnedAt = Date.now();
            spawnTrailObjects(objs);
          }
          triggerLionWalk();
          // Reload dashboard data on any action
          loadDashboard();
        }
      } catch (err) {
        console.error('SSE parse error:', err);
      }
    };
    eventSource.onerror = () => {
      // Reconnect after 10 seconds on error
      eventSource.close();
      if (document.getElementById('dash-lion-canvas')) {
        setTimeout(connectSSE, 10000);
      }
    };
  } catch (err) {
    console.warn('SSE not available, using polling only');
  }
}

async function loadDashboard(shouldRenderQuote = false) {
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const userParam = urlParams.get('user') || urlParams.get('u');

    const data = await publicDashboard.get(userParam);
    if (!data || !data.player) {
      const headerEl = document.getElementById('dash-header');
      if (headerEl) {
        headerEl.innerHTML = `
          <div style="padding:40px 20px; text-align:center;">
            <h2 style="color:#ef4444; margin-bottom:8px;">Profile Not Found or Private</h2>
            <p style="color:#666; font-size:13px;">This public dashboard is currently unavailable or set to private.</p>
            <a href="${window.location.pathname}#dashboard" class="btn btn--primary btn--sm" style="margin-top:12px; display:inline-block; text-decoration:none;">View Home Dashboard</a>
          </div>
        `;
      }
      return;
    }

    renderHeader(data.player, userParam, data.meta);
    renderBars(data.player);
    renderInlineStats(data.player, data.stats);
    renderStats(data.player);
    renderFeed(data.recentActivity || []);
    registerActionObjectsFromDashboard(data);

    const latestActionLog = (data.actionLog || [])[0];
    if (latestActionLog) {
      const logKey = `${latestActionLog.id || ''}|${latestActionLog.action_id || ''}|${latestActionLog.performed_at || ''}`;
      const objs = Array.isArray(latestActionLog.objects) && latestActionLog.objects.length > 0
        ? latestActionLog.objects
        : resolveEventObjects({ action_id: latestActionLog.action_id, action: latestActionLog.action_label });
      const hadPrevLog = Boolean(lastSeenActionLogKey);
      const isNewLog = logKey !== lastSeenActionLogKey;
      const savedEmpty = !localStorage.getItem('battalion_lion_trail_objects') || localStorage.getItem('battalion_lion_trail_objects') === '[]';

      if (isNewLog || savedEmpty) {
        lastSeenActionLogKey = logKey;
        localStorage.setItem('battalion_lion_last_action_log', logKey);
        if (objs.length > 0 && (hadPrevLog || savedEmpty)) {
          const sig = `${latestActionLog.action_id || latestActionLog.action_label || ''}|${objs.map(o => toObjectKey(typeof o === 'string' ? o : o.object_key)).join(',')}`;
          const spawnedRecentlyBySSE = sig === lastSpawnedSignature && (Date.now() - lastSpawnedAt) < 10000;
          if (!spawnedRecentlyBySSE) {
            if (savedEmpty && !isNewLog) {
              const curScroll = Number(localStorage.getItem('battalion_lion_scroll_x')) || 0;
              const bannerW = document.getElementById('dash-lion-banner')?.clientWidth || 960;
              spawnTrailObjects(objs, {
                worldXOverride: curScroll + Math.round(bannerW * 0.78),
                instant: true
              });
            } else {
              spawnTrailObjects(objs);
            }
          }
        }
      }
    }

    const latestAct = (data.recentActivity || [])[0];
    if (latestAct) {
      const activityKey = `${latestAct.created_at || ''}|${latestAct.message || ''}`;
      if (activityKey && activityKey !== lastSeenActivityKey) {
        const hadPrev = Boolean(lastSeenActivityKey);
        lastSeenActivityKey = activityKey;
        localStorage.setItem('battalion_lion_last_activity', activityKey);
        const ageMs = latestAct.created_at ? (Date.now() - new Date(latestAct.created_at).getTime()) : Infinity;
        if ((hadPrev || ageMs < 25000) && Date.now() - lastWalkTriggeredAt > 1200) {
          lastWalkTriggeredAt = Date.now();
          triggerLionWalk();
        }
      }
    }
    if (shouldRenderQuote) {
      renderQuote();
    }
    document.getElementById('last-updated').textContent = `Updated ${new Date().toLocaleTimeString()}`;

    // Check auth silently
    try {
      const res = await auth.check();
      const authLink = document.getElementById('dash-auth-link');
      if (authLink && res.authenticated) {
        authLink.innerHTML = `<a href="#admin" class="btn btn--primary btn--sm" style="text-decoration:none;">Dashboard (${res.player.username}) →</a>`;
      } else if (authLink) {
        authLink.innerHTML = `<button type="button" class="btn btn--ghost btn--sm" id="btn-dash-signin" style="cursor:pointer;">Sign In →</button>`;
        document.getElementById('btn-dash-signin')?.addEventListener('click', () => {
          openCentralAuth((player) => {
            showToast(player?.username ? `Welcome back, ${player.username}!` : 'Signed in successfully!', 'success');
            navigate('#admin');
          });
        });
      }
    } catch (e) {
      // Not logged in
    }
  } catch (err) {
    console.error('Dashboard load error:', err);
    const headerEl = document.getElementById('dash-header');
    if (headerEl) {
      headerEl.innerHTML = `
        <div style="padding:40px 20px; text-align:center;">
          <h2 style="color:#ef4444; margin-bottom:8px;">Unable to Load Dashboard</h2>
          <p style="color:#666; font-size:13px;">${err.message || 'Profile is private or does not exist.'}</p>
          <a href="${window.location.pathname}#dashboard" class="btn btn--primary btn--sm" style="margin-top:12px; display:inline-block; text-decoration:none;">View Home Dashboard</a>
        </div>
      `;
    }
  }
}

function escapeAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderHeader(p, userParam, meta = {}) {
  const el = document.getElementById('dash-header');
  if (!el) return;

  const isCustomUser = Boolean(userParam);
  const isTemplate = meta.is_master_template;

  el.innerHTML = `
    ${isCustomUser ? `
      <div style="margin-bottom:8px;">
        <span style="font-size:11px; text-transform:uppercase; letter-spacing:1px; background:${isTemplate ? '#f3e8ff' : '#dbeafe'}; color:${isTemplate ? '#6b21a8' : '#1e40af'}; padding:3px 8px; border-radius:12px; font-weight:600;">
          ${isTemplate ? '⚙️ Master Startup Template Preview' : '⚔️ Public Shared Profile'}
        </span>
      </div>
    ` : ''}
    <h1 class="dash-header__name">${p.username || 'Commander'}</h1>
    <div class="dash-header__meta">
      <span class="dash-header__level dash-tip dash-tip--left" tabindex="0" data-tip="Character Level: rises as XP fills the XP bar (threshold scales by floor(500 × level^1.8)).">Level ${p.level || 1}</span>
      <span class="dash-header__sep">·</span>
      <span class="dash-header__title dash-tip" tabindex="0" data-tip="Rank Title: advances automatically every 2 levels across 20 tiers, from Recruit (Lv 1–2) up to Sovereign (Lv 39+).">${p.title || 'Recruit'}</span>
      ${p.slug ? `<span class="dash-header__sep">·</span><span style="font-size:12px; opacity:0.6;">@${p.slug}</span>` : ''}
    </div>
  `;
}

function renderBars(p) {
  const el = document.getElementById('dash-bars');
  if (!el) return;
  const hp = p.hp || 0, maxHp = p.max_hp || 100;
  const xp = p.xp || 0, xpNext = p.xp_to_next || 100;
  const healthLevel = p.health_level || 1;
  const healthXp = p.health_xp || 0;
  const healthXpNext = p.health_xp_to_next || 100;
  
  const hpPct = Math.round((hp / maxHp) * 100);
  const xpPct = Math.round((xp / xpNext) * 100);
  const healthPct = Math.round((healthXp / healthXpNext) * 100);

  el.innerHTML = `
    <div class="dash-bar dash-tip dash-tip--left" tabindex="0" data-tip="HP (Health Points): overall wellbeing meter weighted across 7 stats (Health 25%, Energy 20%, Hygiene 15%, Fun 15%, Discipline 10%, Social 10%, inverted Stress 5%). Hitting 0 on a failed quest triggers Burnout.">
      <div class="dash-bar__label"><span>HP</span><span>${hp} / ${maxHp}</span></div>
      <div class="progress-bar"><div class="progress-bar__fill progress-bar__fill--hp" style="width:${hpPct}%"></div></div>
    </div>
    <div class="dash-bar dash-tip dash-tip--left" tabindex="0" data-tip="Health Level: vitality progression fueled by sleep, nutrition, hygiene, fitness, and vitality quests/habits. Each Health Level up adds +10 Max HP and restores HP to full.">
      <div class="dash-bar__label"><span>Health Lv ${healthLevel}</span><span>${healthXp} / ${healthXpNext}</span></div>
      <div class="progress-bar"><div class="progress-bar__fill" style="background:#10b981; width:${healthPct}%"></div></div>
    </div>
    <div class="dash-bar dash-tip dash-tip--left" tabindex="0" data-tip="XP (Experience Points): earned from actions, emotion check-ins, quests, and habits, scaled by your Current Mood multiplier (0.60×–1.40×).">
      <div class="dash-bar__label"><span>XP</span><span>${xp} / ${xpNext}</span></div>
      <div class="progress-bar"><div class="progress-bar__fill progress-bar__fill--xp" style="width:${xpPct}%"></div></div>
    </div>
  `;
}

function renderInlineStats(p, stats) {
  const el = document.getElementById('dash-inline');
  if (!el) return;
  const activeMood = String(p.current_mood || 'okay').toLowerCase();
  const mood = MOOD_META[activeMood] || MOOD_META.okay;
  const moodTip = `Current Mood — ${mood.label} (${mood.mod}): ${mood.desc} Synced from mood & emotion check-ins; scales XP earned from activities.`;

  el.innerHTML = `
    <span class="dash-inline__item dash-tip dash-tip--left" tabindex="0" data-tip="Gold: earned currency awarded alongside XP (~40% of XP on actions and emotion logs, plus quest and habit rewards).">💰 ${p.gold || 0} Gold</span>
    <span class="dash-inline__item dash-tip" tabindex="0" data-tip="${escapeAttr(moodTip)}">${mood.emoji} ${mood.label}</span>
    <span class="dash-inline__item dash-tip" tabindex="0" data-tip="Tasks Done: total structured Quests completed (+5 HP plus scaled XP, Gold, and stat rewards each).">✅ ${p.total_tasks_completed || 0} tasks done</span>
  `;
}

function renderStats(p) {
  const el = document.getElementById('dash-stats');
  if (!el) return;
  const stats = [
    { key: 'energy', name: 'Energy', icon: '⚡', value: p.stat_energy || 0, tip: 'Energy (0–100 · 20% HP weight): daily stamina, alertness, and physical or mental readiness.' },
    { key: 'stress', name: 'Stress', icon: '😰', value: p.stat_stress || 0, tip: 'Stress (0–100 · 5% inverted HP weight): mental and emotional pressure. Lower is better — rising Stress pulls HP down.' },
    { key: 'money', name: 'Money', icon: '💵', value: p.stat_money || 0, tip: 'Money (unclamped): financial health score reflecting spending, saving, and income actions (separate from Gold).' },
    { key: 'social', name: 'Social', icon: '🤝', value: p.stat_social || 0, tip: 'Social (0–100 · 10% HP weight): relationships, communication, connection, and community presence.' },
    { key: 'health', name: 'Health', icon: '❤️', value: p.stat_health || 0, tip: 'Health (0–100 · 25% HP weight): largest contributor to HP — tracks nutrition, sleep, fitness, and medical care.' },
    { key: 'hygiene', name: 'Hygiene', icon: '🧼', value: p.stat_hygiene || 0, tip: 'Hygiene (0–100 · 15% HP weight): cleanliness, grooming, and personal environment upkeep.' },
    { key: 'fun', name: 'Fun', icon: '🎮', value: p.stat_fun || 0, tip: 'Fun (0–100 · 15% HP weight): joy, play, hobbies, leisure, and creative recharge.' },
    { key: 'discipline', name: 'Discipline', icon: '🎯', value: p.stat_discipline || 0, tip: 'Discipline (0–100 · 10% HP weight): consistency, focus, structure, and follow-through.' },
  ];
  el.innerHTML = stats.map(s => `
    <div class="dash-stat dash-stat--${s.key} dash-tip" tabindex="0" data-tip="${escapeAttr(s.tip)}">
      <span class="dash-stat__icon">${s.icon}</span>
      <span class="dash-stat__name">${s.name}</span>
      <span class="dash-stat__value">${s.value}</span>
    </div>
  `).join('');
}

function renderFeed(activities) {
  const el = document.getElementById('dash-feed');
  if (!el) return;
  const visibleActivities = (activities || []).filter(a => {
    const type = String(a?.type || '').toLowerCase();
    const msg = String(a?.message || '').toLowerCase();
    if (type === 'undo') return false;
    if (msg.startsWith('🗑️') || msg.startsWith('⟲')) return false;
    if (/\b(cleared|deleted|undone|full reset)\b/.test(msg)) return false;
    return true;
  });
  if (visibleActivities.length === 0) {
    el.innerHTML = '<div class="dash-feed__empty">No activity yet</div>';
    return;
  }
  el.innerHTML = visibleActivities.map((a, i) => {
    const time = timeAgo(a.created_at);
    return `
      <div class="dash-feed__item ${i % 2 === 0 ? '' : 'dash-feed__item--alt'}">
        <span class="dash-feed__icon">${a.icon || '📋'}</span>
        <span class="dash-feed__msg">${a.message}</span>
        <span class="dash-feed__time">${time}</span>
        ${a.xp_earned ? `<span class="dash-feed__badge dash-feed__badge--xp">+${a.xp_earned} XP</span>` : ''}
        ${a.gold_earned ? `<span class="dash-feed__badge dash-feed__badge--gold">+${a.gold_earned} G</span>` : ''}
      </div>
    `;
  }).join('');
}

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Math.max(0, Date.now() - new Date(dateStr).getTime());
  const secs = Math.floor(diff / 1000);
  const mins = Math.floor(secs / 60);
  const hrs = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);
  if (secs < 60) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (hrs < 24) return `${hrs}h ago`;
  if (days === 1) return 'yesterday';
  return `${days}d ago`;
}

function renderQuote() {
  const el = document.getElementById('dash-quote');
  if (!el) return;
  const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
  el.textContent = `"${randomQuote}"`;
}
