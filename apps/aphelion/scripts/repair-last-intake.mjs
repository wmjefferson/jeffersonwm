import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const KEEP_ROOT = '\\\\JEFFERSHIZZLE-D\\Dotcoms E\\images\\keep';
const HISTORY_PATH = path.join(KEEP_ROOT, '.aphelion-rename-history.json');
const ARCHIVE_PATH = path.join(KEEP_ROOT, '.aphelion-rename-history.json.backup-before-07-08-merge-2026-12-16T03-37-04-048Z');
const SOURCE_FOLDERS = ['07 - 04979-05978', '08 - 05979-06869'];
const TARGET_FOLDER = '07 - 04979-05111';

function hashFile(filePath) {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256');
    const stream = createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

function sortKey(name) {
  return path.parse(name).name.toLowerCase().split('.')[0];
}

async function main() {
  const current = JSON.parse(await readFile(HISTORY_PATH, 'utf8'));
  const archived = JSON.parse(await readFile(ARCHIVE_PATH, 'utf8'));
  const archiveNames = new Set();
  const archiveHashes = new Set();
  for (const record of [...(archived.entries ?? []), ...(archived.deletions ?? [])]) {
    if (record.oldBasename) archiveNames.add(record.oldBasename.toLowerCase());
    if (record.sha256) archiveHashes.add(record.sha256.toLowerCase());
  }

  const intake = current.entries.filter((entry) => entry.source === 'intake:00-new-canonical');
  const retained = intake
    .filter((entry) => entry.oldBasename && !archiveNames.has(entry.oldBasename.toLowerCase()) && !archiveHashes.has(entry.sha256.toLowerCase()))
    .sort((left, right) => sortKey(left.oldBasename).localeCompare(sortKey(right.oldBasename), undefined, { numeric: true }) || left.oldBasename.localeCompare(right.oldBasename, undefined, { numeric: true }));
  if (intake.length !== 1891 || retained.length !== 133) {
    throw new Error(`Expected 1891 intake entries and 133 truly new files; found ${intake.length} and ${retained.length}.`);
  }

  for (const entry of retained) {
    const sourcePath = path.join(KEEP_ROOT, entry.newRelativePath);
    if ((await hashFile(sourcePath)) !== entry.sha256) throw new Error(`Hash mismatch: ${entry.newRelativePath}`);
  }

  const timestamp = new Date().toISOString();
  const slug = timestamp.replace(/[:.]/g, '-');
  const backupPath = `${HISTORY_PATH}.backup-before-last-intake-repair-${slug}`;
  const manifestPath = path.join(KEEP_ROOT, `.aphelion-last-intake-repair-${slug}.json`);
  const temporaryRoot = path.join(KEEP_ROOT, `.aphelion-last-intake-repair-${slug}`);
  const moves = retained.map((entry, index) => {
    const sequenceNumber = 4979 + index;
    const newBasename = `${String(sequenceNumber).padStart(5, '0')}${path.extname(entry.newBasename)}`;
    return { ...entry, sequenceNumber, newBasename, newRelativePath: `${TARGET_FOLDER}/${newBasename}` };
  });
  await copyFile(HISTORY_PATH, backupPath);
  await writeFile(manifestPath, `${JSON.stringify({ timestamp, sourceFolders: SOURCE_FOLDERS, targetFolder: TARGET_FOLDER, retained: moves }, null, 2)}\n`, 'utf8');
  await mkdir(temporaryRoot);
  for (const folder of SOURCE_FOLDERS) await rename(path.join(KEEP_ROOT, folder), path.join(temporaryRoot, folder));
  await mkdir(path.join(KEEP_ROOT, TARGET_FOLDER));
  for (const entry of moves) {
    const oldFolder = intake.find((candidate) => candidate.oldBasename === entry.oldBasename).newRelativePath.split('/')[0];
    await rename(path.join(temporaryRoot, oldFolder, path.basename(intake.find((candidate) => candidate.oldBasename === entry.oldBasename).newRelativePath)), path.join(KEEP_ROOT, entry.newRelativePath));
  }

  const stableEntries = current.entries.filter((entry) => entry.source !== 'intake:00-new-canonical');
  const repairedEntries = moves.map((entry) => ({
    renamedAt: timestamp,
    source: 'intake:00-new-canonical',
    oldRelativePath: entry.oldRelativePath,
    oldBasename: entry.oldBasename,
    newRelativePath: entry.newRelativePath,
    newBasename: entry.newBasename,
    sha256: entry.sha256,
    size: entry.size,
    mtimeMs: entry.mtimeMs,
    sequenceNumber: entry.sequenceNumber,
    folderBlock: '04979-05111',
  }));
  current.updatedAt = timestamp;
  current.entries = [...stableEntries, ...repairedEntries];
  await writeFile(HISTORY_PATH, `${JSON.stringify(current, null, 2)}\n`, 'utf8');
  await rm(temporaryRoot, { recursive: true, force: false });
  console.log(`Retained ${repairedEntries.length} new images; removed ${intake.length - repairedEntries.length} older files.`);
  console.log(`History backup: ${backupPath}`);
  console.log(`Manifest: ${manifestPath}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
