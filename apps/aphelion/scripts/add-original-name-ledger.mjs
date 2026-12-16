import { copyFile, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const KEEP_ROOT = '\\\\JEFFERSHIZZLE-D\\Dotcoms E\\images\\keep';
const HISTORY_PATH = path.join(KEEP_ROOT, '.aphelion-rename-history.json');
const ARCHIVE_PATH = path.join(KEEP_ROOT, '.aphelion-rename-history.json.backup-before-07-08-merge-2026-12-16T03-37-04-048Z');

async function main() {
  const history = JSON.parse(await readFile(HISTORY_PATH, 'utf8'));
  const archive = JSON.parse(await readFile(ARCHIVE_PATH, 'utf8'));
  const names = new Set(history.knownOriginalBasenames ?? []);
  for (const record of [...(history.entries ?? []), ...(history.deletions ?? []), ...(archive.entries ?? []), ...(archive.deletions ?? [])]) {
    if (record.oldBasename) names.add(record.oldBasename.toLowerCase());
  }
  const timestamp = new Date().toISOString();
  const backupPath = `${HISTORY_PATH}.backup-before-original-name-ledger-${timestamp.replace(/[:.]/g, '-')}`;
  await copyFile(HISTORY_PATH, backupPath);
  history.updatedAt = timestamp;
  history.knownOriginalBasenames = [...names].sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));
  await writeFile(HISTORY_PATH, `${JSON.stringify(history, null, 2)}\n`, 'utf8');
  console.log(`Added ${history.knownOriginalBasenames.length} known original filename identifiers.`);
  console.log(`History backup: ${backupPath}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
