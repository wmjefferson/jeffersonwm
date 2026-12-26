const fs = require('fs');
const path = require('path');
const { db } = require('./db');
const { initDatabase } = require('./schema');

const DEFAULT_ATLAS_JSON = path.resolve(
  'C:/Users/Bill/.gemini/antigravity/brain/d5f90eae-45ea-46a8-aaa8-a57678e30fb0/action-objects-atlas.json'
);

async function syncSpriteAtlas(atlasPath = DEFAULT_ATLAS_JSON) {
  await initDatabase();
  const payload = JSON.parse(fs.readFileSync(atlasPath, 'utf8'));
  const sheet = payload.sheet || 'action-objects-atlas.png';
  const sprites = payload.sprites || {};
  const entries = Object.entries(sprites);

  let updated = 0;
  for (const [key, meta] of entries) {
    const label = String(meta.label || key.replace(/_/g, ' ')).trim().toLowerCase();
    const x = Number(meta.x);
    const y = Number(meta.y);
    const w = Number(meta.w || payload.tileWidth || 20);
    const h = Number(meta.h || payload.tileHeight || 20);
    const [res] = await db.execute(
      `INSERT INTO objects (object_key, label, sprite_sheet, sprite_x, sprite_y, sprite_w, sprite_h)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         label = VALUES(label),
         sprite_sheet = VALUES(sprite_sheet),
         sprite_x = VALUES(sprite_x),
         sprite_y = VALUES(sprite_y),
         sprite_w = VALUES(sprite_w),
         sprite_h = VALUES(sprite_h)`,
      [key, label, sheet, x, y, w, h]
    );
    if (res.affectedRows > 0) updated++;
  }

  const [[{ sprite_count }]] = await db.execute(
    'SELECT COUNT(*) AS sprite_count FROM objects WHERE sprite_sheet IS NOT NULL'
  );
  console.log(`SYNCED_SPRITE_ATLAS: entries=${entries.length}, updated=${updated}, total_objects_with_sprites=${sprite_count}`);
  return { entries: entries.length, updated, sprite_count };
}

if (require.main === module) {
  syncSpriteAtlas()
    .then(() => process.exit(0))
    .catch(err => {
      console.error('Sync sprite atlas error:', err);
      process.exit(1);
    });
}

module.exports = { syncSpriteAtlas };
