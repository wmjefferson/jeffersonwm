const { db } = require('../db/db');

function toObjectKey(label) {
  return String(label || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * Fetch full object records (up to 5) associated with a single action_id.
 */
async function getObjectsForAction(actionId) {
  if (!actionId) return [];
  const [rows] = await db.execute(
    `SELECT o.object_key, o.label, o.sprite_sheet, o.sprite_x, o.sprite_y, o.sprite_w, o.sprite_h
     FROM action_objects ao
     JOIN objects o ON o.object_key = ao.object_key
     WHERE ao.action_id = ?
     ORDER BY ao.sort_order ASC, ao.id ASC`,
    [actionId]
  );
  return rows;
}

/**
 * Batch-attach ordered `objects` (label array) to any list of action or log rows.
 */
async function attachObjectsToRows(rows, idField = 'action_id') {
  if (!Array.isArray(rows) || rows.length === 0) return rows;
  const ids = Array.from(new Set(rows.map(r => r && r[idField]).filter(Boolean)));
  if (ids.length === 0) {
    return rows.map(r => ({ ...r, objects: [] }));
  }

  const placeholders = ids.map(() => '?').join(', ');
  const [links] = await db.execute(
    `SELECT ao.action_id, o.object_key, o.label
     FROM action_objects ao
     JOIN objects o ON o.object_key = ao.object_key
     WHERE ao.action_id IN (${placeholders})
     ORDER BY ao.sort_order ASC, ao.id ASC`,
    ids
  );

  const byAction = new Map();
  for (const link of links) {
    if (!byAction.has(link.action_id)) byAction.set(link.action_id, []);
    byAction.get(link.action_id).push(link.label);
  }

  return rows.map(r => ({
    ...r,
    objects: byAction.get(r[idField]) || []
  }));
}

/**
 * Replace the ordered list (max 5) of associated objects for an action_id.
 */
async function setObjectsForAction(actionId, objectLabels) {
  if (!actionId || !Array.isArray(objectLabels)) return [];
  const cleanLabels = [];
  const seenKeys = new Set();
  for (const raw of objectLabels) {
    const label = String(raw || '').trim().toLowerCase();
    const key = toObjectKey(label);
    if (!key || seenKeys.has(key)) continue;
    seenKeys.add(key);
    cleanLabels.push({ key, label });
    if (cleanLabels.length >= 5) break;
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    for (const item of cleanLabels) {
      await conn.execute(
        `INSERT INTO objects (object_key, label) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE label = VALUES(label)`,
        [item.key, item.label]
      );
    }
    await conn.execute('DELETE FROM action_objects WHERE action_id = ?', [actionId]);
    for (let i = 0; i < cleanLabels.length; i++) {
      await conn.execute(
        'INSERT INTO action_objects (action_id, object_key, sort_order) VALUES (?, ?, ?)',
        [actionId, cleanLabels[i].key, i]
      );
    }
    await conn.commit();
    return cleanLabels.map(i => i.label);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = {
  toObjectKey,
  getObjectsForAction,
  attachObjectsToRows,
  setObjectsForAction
};
