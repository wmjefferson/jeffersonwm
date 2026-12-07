import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import {
  copyFile,
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';

const KEEP_ROOT = '\\\\JEFFERSHIZZLE-D\\Dotcoms E\\images\\keep';
const HISTORY_PATH = path.join(KEEP_ROOT, '.aphelion-rename-history.json');
const SOURCE_FOLDERS = [
  '01 - 00001-01000',
  '02 - 01001-02000',
  '03 - 02001-03000',
  '04 - 03001-04000',
  '05 - 04001-04506',
  '06 - 04507-04776',
];
const TARGET_COUNT = 4776;
const BLOCK_SIZE = 1000;
const apply = process.argv.includes('--apply');

function hashFile(filePath) {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256');
    const stream = createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

function toPosixRelative(filePath) {
  return path.relative(KEEP_ROOT, filePath).replace(/\\/g, '/');
}

function targetFolder(sequenceNumber) {
  const blockIndex = Math.floor((sequenceNumber - 1) / BLOCK_SIZE) + 1;
  const start = (blockIndex - 1) * BLOCK_SIZE + 1;
  const end = Math.min(start + BLOCK_SIZE - 1, TARGET_COUNT);
  return `${String(blockIndex).padStart(2, '0')} - ${String(start).padStart(5, '0')}-${String(end).padStart(5, '0')}`;
}

function originalSortKey(oldBasename) {
  if (!oldBasename) return '';
  const stem = path.parse(oldBasename).name.toLowerCase();
  // The leading generated identifier is the closest available chronological key.
  return stem.split('.')[0];
}

async function listSourceFiles() {
  const files = [];
  for (const folder of SOURCE_FOLDERS) {
    const folderPath = path.join(KEEP_ROOT, folder);
    const entries = await readdir(folderPath, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile() || !/^\d{5}\.(png|jpe?g|webp)$/i.test(entry.name)) continue;
      const fullPath = path.join(folderPath, entry.name);
      files.push({
        fullPath,
        relativePath: toPosixRelative(fullPath),
        sequenceNumber: Number(path.parse(entry.name).name),
        extension: path.extname(entry.name).toLowerCase(),
      });
    }
  }

  if (files.length !== TARGET_COUNT) {
    throw new Error(`Expected ${TARGET_COUNT} images in folders 01-06; found ${files.length}.`);
  }

  return files.sort((left, right) => left.sequenceNumber - right.sequenceNumber);
}

function buildHistoryIndexes(entries) {
  const byCurrentPath = new Map();
  const originalsByHash = new Map();

  for (const entry of entries) {
    if (entry.newRelativePath) byCurrentPath.set(entry.newRelativePath, entry);
    if (entry.sha256 && entry.oldBasename) {
      if (!originalsByHash.has(entry.sha256)) originalsByHash.set(entry.sha256, entry);
    }
  }

  return { byCurrentPath, originalsByHash };
}

async function buildPlan(history) {
  const files = await listSourceFiles();
  const { byCurrentPath, originalsByHash } = buildHistoryIndexes(history.entries ?? []);
  const plan = [];
  const missingOriginals = [];
  const hashMismatches = [];

  for (const file of files) {
    const sha256 = await hashFile(file.fullPath);
    const pathEntry = byCurrentPath.get(file.relativePath);
    const hashEntry = originalsByHash.get(sha256);
    const sourceEntry = pathEntry?.oldBasename ? pathEntry : hashEntry;
    const recoveredExistingOrder = !sourceEntry?.oldBasename
      && pathEntry?.source === 'sequence:block-06-recovery';

    if (!sourceEntry?.oldBasename && !recoveredExistingOrder) {
      missingOriginals.push(file.relativePath);
      continue;
    }

    // A path entry is trusted only when its recorded content still matches.
    if (pathEntry?.sha256 && pathEntry.sha256 !== sha256 && !hashEntry) {
      hashMismatches.push(file.relativePath);
      continue;
    }

    plan.push({
      ...file,
      sha256,
      oldBasename: sourceEntry?.oldBasename ?? null,
      oldRelativePath: sourceEntry?.oldRelativePath ?? null,
      source: sourceEntry?.source ?? pathEntry.source,
      recoveredExistingOrder,
      size: (await stat(file.fullPath)).size,
      mtimeMs: (await stat(file.fullPath)).mtimeMs,
    });
  }

  if (missingOriginals.length || hashMismatches.length) {
    throw new Error(
      `Cannot build a safe plan: ${missingOriginals.length} file(s) lack original names and ${hashMismatches.length} have no matching history hash.`
    );
  }

  const seenOriginals = new Set();
  for (const item of plan) {
    if (!item.oldBasename) continue;
    const key = item.oldBasename.toLowerCase();
    if (seenOriginals.has(key)) throw new Error(`Duplicate original filename in plan: ${item.oldBasename}`);
    seenOriginals.add(key);
  }

  return plan
    .sort((left, right) =>
      Number(left.recoveredExistingOrder) - Number(right.recoveredExistingOrder)
      || (left.recoveredExistingOrder ? left.previousSequenceNumber - right.previousSequenceNumber : 0)
      || originalSortKey(left.oldBasename).localeCompare(originalSortKey(right.oldBasename), undefined, { numeric: true })
      || String(left.oldBasename ?? '').localeCompare(String(right.oldBasename ?? ''), undefined, { numeric: true })
    )
    .map((item, index) => {
      const sequenceNumber = index + 1;
      const folder = targetFolder(sequenceNumber);
      const newBasename = `${String(sequenceNumber).padStart(5, '0')}${item.extension}`;
      return {
        ...item,
        previousSequenceNumber: item.sequenceNumber,
        sequenceNumber,
        newBasename,
        newRelativePath: `${folder}/${newBasename}`,
        folderBlock: `${String((Math.floor((sequenceNumber - 1) / BLOCK_SIZE) * BLOCK_SIZE) + 1).padStart(5, '0')}-${String(Math.min((Math.floor((sequenceNumber - 1) / BLOCK_SIZE) + 1) * BLOCK_SIZE, TARGET_COUNT)).padStart(5, '0')}`,
      };
    });
}

async function applyPlan(plan, history) {
  const timestamp = new Date().toISOString();
  const slug = timestamp.replace(/[:.]/g, '-');
  const historyBackupPath = `${HISTORY_PATH}.backup-${slug}`;
  const manifestPath = path.join(KEEP_ROOT, `.aphelion-resequence-01-06-${slug}.json`);
  const temporaryRoot = path.join(KEEP_ROOT, `.aphelion-resequence-01-06-${slug}`);
  const manifest = { timestamp, sourceFolders: SOURCE_FOLDERS, plan };

  await copyFile(HISTORY_PATH, historyBackupPath);
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  await mkdir(temporaryRoot);

  // Move whole folders first so every source filename stays available for rollback.
  for (const folder of SOURCE_FOLDERS) {
    await rename(path.join(KEEP_ROOT, folder), path.join(temporaryRoot, folder));
  }

  for (const folder of [...new Set(plan.map((item) => path.dirname(item.newRelativePath)))]) {
    await mkdir(path.join(KEEP_ROOT, folder));
  }

  for (const item of plan) {
    const originalFolder = item.relativePath.split('/')[0];
    const from = path.join(temporaryRoot, originalFolder, path.basename(item.relativePath));
    const to = path.join(KEEP_ROOT, item.newRelativePath);
    await rename(from, to);
  }

  // Windows may leave Thumbs.db in source folders; remove the now image-free rollback tree.
  await rm(temporaryRoot, { recursive: true, force: false });

  const entries = plan.map((item) => ({
    renamedAt: timestamp,
    source: 'resequence:historical-filename-best-guess',
    recoveryNote: item.recoveredExistingOrder ? 'Original filename was unavailable; preserved the validated block-06 relative order.' : undefined,
    oldRelativePath: item.oldRelativePath,
    oldBasename: item.oldBasename,
    newRelativePath: item.newRelativePath,
    newBasename: item.newBasename,
    sha256: item.sha256,
    size: item.size,
    mtimeMs: item.mtimeMs,
    sequenceNumber: Number(path.parse(item.newBasename).name),
    folderBlock: item.folderBlock,
  }));

  history.updatedAt = timestamp;
  history.entries = [...(history.entries ?? []), ...entries];
  await writeFile(HISTORY_PATH, `${JSON.stringify(history, null, 2)}\n`, 'utf8');

  return { historyBackupPath, manifestPath };
}

async function main() {
  const history = JSON.parse(await readFile(HISTORY_PATH, 'utf8'));
  const plan = await buildPlan(history);
  const changedPositions = plan.filter((item) => item.previousSequenceNumber !== item.sequenceNumber).length;
  const recoveredOrderCount = plan.filter((item) => item.recoveredExistingOrder).length;

  console.log(`Mode: ${apply ? 'APPLY' : 'PREVIEW'}`);
  console.log(`Images: ${plan.length}`);
  console.log(`Target folders: 01-05 (maximum ${BLOCK_SIZE} images each)`);
  console.log(`Sequence: 00001-${String(TARGET_COUNT).padStart(5, '0')}`);
  console.log(`Ordered by: recovered original filename key`);
  console.log(`First: ${plan[0].oldBasename ?? `recovered ${plan[0].previousSequenceNumber}`} -> ${plan[0].newRelativePath}`);
  console.log(`Last: ${plan.at(-1).oldBasename ?? `recovered ${plan.at(-1).previousSequenceNumber}`} -> ${plan.at(-1).newRelativePath}`);
  console.log(`Plan entries: ${changedPositions}`);
  console.log(`Recovered-order tail entries: ${recoveredOrderCount}`);

  if (!apply) {
    console.log('Preview only. Re-run with --apply after reviewing this plan.');
    return;
  }

  const result = await applyPlan(plan, history);
  console.log(`Applied ${plan.length} moves.`);
  console.log(`History backup: ${result.historyBackupPath}`);
  console.log(`Rollback manifest: ${result.manifestPath}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
