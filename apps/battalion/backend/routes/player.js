const express = require('express');
const { db } = require('../db/db');
const { requireAuth } = require('../middleware/auth');
const { generateUniqueSlug } = require('../utils/accountProvisioner');
const gameEngine = require('../utils/gameEngine');

const router = express.Router();

// All routes require authentication
router.use(requireAuth);

// GET /api/player - Get full player object for active user context
router.get('/', async (req, res) => {
  try {
    const [[player]] = await db.execute('SELECT * FROM player WHERE id = ?', [req.userId]);
    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    const expectedTitle = gameEngine.getTitleForLevel(player.level);
    if (player.title !== expectedTitle) {
      player.title = expectedTitle;
      await db.execute('UPDATE player SET title = ? WHERE id = ?', [expectedTitle, req.userId]);
    }

    // Omit password_hash
    const { password_hash, ...playerData } = player;
    res.json(playerData);
  } catch (err) {
    console.error('Get player error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/player - Update player fields
router.put('/', async (req, res) => {
  try {
    const {
      username,
      avatar,
      notifications_enabled,
      notification_interval,
      notification_time,
      is_public,
      slug
    } = req.body;

    const updates = [];
    const values = [];

    if (username !== undefined) {
      updates.push('username = ?');
      values.push(username);
    }
    if (avatar !== undefined) {
      updates.push('avatar = ?');
      values.push(avatar);
    }
    if (notifications_enabled !== undefined) {
      updates.push('notifications_enabled = ?');
      values.push(notifications_enabled ? 1 : 0);
    }
    if (notification_interval !== undefined) {
      updates.push('notification_interval = ?');
      values.push(notification_interval);
    }
    if (notification_time !== undefined) {
      updates.push('notification_time = ?');
      values.push(notification_time);
    }
    if (is_public !== undefined) {
      updates.push('is_public = ?');
      values.push(is_public ? 1 : 0);
    }
    if (slug !== undefined) {
      const cleanSlug = await generateUniqueSlug(slug);
      updates.push('slug = ?');
      values.push(cleanSlug);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push('updated_at = NOW()');
    values.push(req.userId);
    const sql = `UPDATE player SET ${updates.join(', ')} WHERE id = ?`;
    await db.execute(sql, values);

    const [[player]] = await db.execute('SELECT * FROM player WHERE id = ?', [req.userId]);
    const { password_hash, ...playerData } = player;
    res.json(playerData);
  } catch (err) {
    console.error('Update player error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/player/widget-panel - Get web-configured Android action panel widget layout
router.get('/widget-panel', async (req, res) => {
  try {
    const [[player]] = await db.execute(
      'SELECT widget_panel_config FROM player WHERE id = ? LIMIT 1',
      [req.userId]
    );
    let config = { columns: 3, items: [] };
    if (player && player.widget_panel_config) {
      try {
        const parsed = typeof player.widget_panel_config === 'string'
          ? JSON.parse(player.widget_panel_config)
          : player.widget_panel_config;
        if (parsed && typeof parsed === 'object') {
          config = {
            columns: Math.min(Math.max(parseInt(parsed.columns, 10) || 3, 2), 4),
            items: Array.isArray(parsed.items) ? parsed.items : []
          };
        }
      } catch (_) {}
    }
    res.json(config);
  } catch (err) {
    console.error('Get widget panel error:', err);
    res.status(500).json({ error: 'Failed to load widget panel config' });
  }
});

// PUT /api/player/widget-panel - Save web-configured Android action panel widget layout
router.put('/widget-panel', async (req, res) => {
  try {
    const body = req.body || {};
    const columns = Math.min(Math.max(parseInt(body.columns, 10) || 3, 2), 4);
    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 24) : [];

    const sanitizedItems = rawItems
      .filter(it => it && typeof it === 'object' && (it.id || it.label))
      .map(it => ({
        type: it.type === 'emotion' ? 'emotion' : 'action',
        id: String(it.id || it.label || '').slice(0, 100),
        label: String(it.label || it.name || it.id || '').slice(0, 80),
        category: String(it.category || '').slice(0, 80),
        icon: String(it.icon || (it.type === 'emotion' ? '💭' : '⚔')).slice(0, 12),
        badge: String(it.badge || '').slice(0, 40),
        color: /^#[0-9A-Fa-f]{6}$/.test(String(it.color || '')) ? String(it.color) : '#16213E'
      }));

    const config = {
      columns,
      items: sanitizedItems,
      updated_at: new Date().toISOString()
    };

    await db.execute(
      'UPDATE player SET widget_panel_config = ?, updated_at = NOW() WHERE id = ?',
      [JSON.stringify(config), req.userId]
    );

    res.json(config);
  } catch (err) {
    console.error('Update widget panel error:', err);
    res.status(500).json({ error: 'Failed to save widget panel config' });
  }
});

// GET /api/player/activity - Get clear/reset/undo system notices for Admin Activity Log
router.get('/activity', async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);
    const [rows] = await db.execute(
      `SELECT id, type, message, icon, xp_earned, gold_earned, created_at
       FROM activity_feed
       WHERE user_id = ?
         AND (type IN ('system', 'undo')
              OR message LIKE '🗑️%'
              OR message LIKE '⟲%'
              OR LOWER(message) LIKE '%cleared%'
              OR LOWER(message) LIKE '%deleted%'
              OR LOWER(message) LIKE '%undone%'
              OR LOWER(message) LIKE '%full reset%')
       ORDER BY created_at DESC
       LIMIT ${limit}`,
      [req.userId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Get player activity error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
