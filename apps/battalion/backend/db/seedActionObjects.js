const fs = require('fs');
const path = require('path');
const { db } = require('./db');
const { initDatabase } = require('./schema');

const DEFAULT_CATALOG_PATH = path.resolve(
  'C:/Users/Bill/.gemini/antigravity/brain/d5f90eae-45ea-46a8-aaa8-a57678e30fb0/action_objects_catalog.json'
);

function toObjectKey(label) {
  return String(label || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

async function seedActionObjects(catalogPath = DEFAULT_CATALOG_PATH) {
  await initDatabase();

  const raw = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const actions = Array.isArray(raw.actions) ? raw.actions : [];
  if (!actions.length) {
    throw new Error(`No actions found in ${catalogPath}`);
  }

  // Verify zero slug collisions across unique object labels
  const keyToLabel = new Map();
  for (const item of actions) {
    for (const label of item.objects || []) {
      const cleanLabel = String(label).trim().toLowerCase();
      const key = toObjectKey(cleanLabel);
      if (!key) throw new Error(`Empty object_key for label: ${label}`);
      if (keyToLabel.has(key) && keyToLabel.get(key) !== cleanLabel) {
        throw new Error(`Object key collision: ${key} -> "${keyToLabel.get(key)}" vs "${cleanLabel}"`);
      }
      keyToLabel.set(key, cleanLabel);
    }
  }

  // Fetch valid action_ids currently in MySQL so orphaned entries don't fail FK checks
  const [existingActions] = await db.execute('SELECT action_id FROM actions');
  const validActionIds = new Set(existingActions.map(r => r.action_id));

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Upsert unique objects (preserving any existing sprite coordinates)
    const objEntries = Array.from(keyToLabel.entries());
    const OBJ_BATCH = 200;
    for (let i = 0; i < objEntries.length; i += OBJ_BATCH) {
      const batch = objEntries.slice(i, i + OBJ_BATCH);
      const placeholders = batch.map(() => '(?, ?)').join(', ');
      const values = batch.flatMap(([key, label]) => [key, label]);
      await conn.execute(
        `INSERT INTO objects (object_key, label) VALUES ${placeholders}
         ON DUPLICATE KEY UPDATE label = VALUES(label)`,
        values
      );
    }

    // Build action_objects rows
    const linkRows = [];
    let skippedMissingActions = 0;
    for (const item of actions) {
      if (!validActionIds.has(item.action_id)) {
        skippedMissingActions++;
        continue;
      }
      (item.objects || []).slice(0, 5).forEach((label, idx) => {
        const key = toObjectKey(label);
        linkRows.push([item.action_id, key, idx]);
      });
    }

    // Replace action_objects cleanly from catalog
    await conn.execute('DELETE FROM action_objects');
    const LINK_BATCH = 400;
    for (let i = 0; i < linkRows.length; i += LINK_BATCH) {
      const batch = linkRows.slice(i, i + LINK_BATCH);
      const placeholders = batch.map(() => '(?, ?, ?)').join(', ');
      const values = batch.flat();
      await conn.execute(
        `INSERT INTO action_objects (action_id, object_key, sort_order) VALUES ${placeholders}`,
        values
      );
    }

    await conn.commit();

    const [[{ obj_count }]] = await db.execute('SELECT COUNT(*) AS obj_count FROM objects');
    const [[{ link_count }]] = await db.execute('SELECT COUNT(*) AS link_count FROM action_objects');
    const [[{ mapped_actions }]] = await db.execute('SELECT COUNT(DISTINCT action_id) AS mapped_actions FROM action_objects');

    console.log(
      `SEEDED_ACTION_OBJECTS: objects=${obj_count}, action_objects=${link_count}, mapped_actions=${mapped_actions}, skipped_missing_actions=${skippedMissingActions}`
    );
    return { obj_count, link_count, mapped_actions, skippedMissingActions };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

if (require.main === module) {
  seedActionObjects()
    .then(() => process.exit(0))
    .catch(err => {
      console.error('Seed action objects error:', err);
      process.exit(1);
    });
}

module.exports = { seedActionObjects, toObjectKey };
