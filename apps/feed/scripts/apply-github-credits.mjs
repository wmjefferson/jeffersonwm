// Apply reviewed GitHub credits without editing the imported titles or notes.
// Run from apps/feed with the Feed database environment. Dry run unless --apply is passed.
import 'dotenv/config';
import mysql from 'mysql2/promise';
import { readFileSync } from 'node:fs';

const credits = JSON.parse(readFileSync(new URL('./github-credits.json', import.meta.url), 'utf8'));
const { MYSQL_HOST: host, MYSQL_USER: user, MYSQL_PASSWORD: password, MYSQL_DATABASE: database } = process.env;
if (!host || !user || !password || !database) throw new Error('Missing Feed database configuration');
const db = await mysql.createConnection({ host, user, password, database });
const apply = process.argv.includes('--apply');
try {
  const [columns] = await db.query("SHOW COLUMNS FROM feed_items LIKE 'github_credit'");
  if (!columns.length && apply) await db.query('ALTER TABLE feed_items ADD COLUMN github_credit TEXT NULL');
  await db.beginTransaction();
  const [items] = await db.query("SELECT id, title, url" + (columns.length || apply ? ", github_credit" : "") +
    " FROM feed_items WHERE source='github' AND url IN (?)" + (apply ? " FOR UPDATE" : ""), [Object.keys(credits)]);
  let changed = 0;
  const matched = new Set();
  for (const item of items) {
    const credit = credits[item.url];
    if (!credit) continue;
    if (!item.url.includes('#issuecomment-') && !/ opened an issue in /i.test(item.title)) continue;
    matched.add(item.url);
    const value = JSON.stringify(credit);
    if (item.github_credit === value) continue;
    if (item.github_credit != null) throw new Error('Conflicting credit on entry ' + item.id);
    if (apply) await db.execute("UPDATE feed_items SET github_credit=? WHERE id=? AND github_credit IS NULL", [value,item.id]);
    changed++;
  }
  console.log({apply, matchedNotes: matched.size, changed});
  await db.commit();
} catch (error) {
  await db.rollback();
  throw error;
} finally {
  await db.end();
}
