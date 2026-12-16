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
const INTAKE_FOLDER = '00 - NEW';
const HISTORY_PATH = path.join(KEEP_ROOT, '.aphelion-rename-history.json');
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

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      if (index >= items.length) return;
      results[index] = await worker(items[index]);
    }
  }));
  return results;
}

function padded(value) {
  return String(value).padStart(5, '0');
}

function destination(sequenceNumber, maximumSequence) {
  const offset = sequenceNumber - 4979;
  const blockIndex = 7 + Math.floor(offset / BLOCK_SIZE);
  const start = 4979 + Math.floor(offset / BLOCK_SIZE) * BLOCK_SIZE;
  const end = Math.min(start + BLOCK_SIZE - 1, maximumSequence);
  const folder = `${String(blockIndex).padStart(2, '0')} - ${padded(start)}-${padded(end)}`;
  return { folder, relativePath: `${folder}/${padded(sequenceNumber)}` };
}

function sortKey(name) {
  return path.parse(name).name.toLowerCase().split('.')[0];
}

async function listIntakeImages() {
  const intakePath = path.join(KEEP_ROOT, INTAKE_FOLDER);
  const entries = await readdir(intakePath, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && /\.(png|jpe?g|webp)$/i.test(entry.name))
    .map((entry) => ({
      name: entry.name,
      fullPath: path.join(intakePath, entry.name),
      relativePath: `${INTAKE_FOLDER}/${entry.name}`,
      extension: path.extname(entry.name).toLowerCase(),
    }));
}

function historyIndexes(history) {
  const hashes = new Set();
  const names = new Set();
  for (const record of [...(history.entries ?? []), ...(history.deletions ?? [])]) {
    if (record.sha256) hashes.add(record.sha256.toLowerCase());
    if (record.oldBasename) names.add(record.oldBasename.toLowerCase());
  }
  return { hashes, names };
}

async function buildPlan(history) {
  const { hashes: historyHashes, names: historyNames } = historyIndexes(history);
  const intake = await listIntakeImages();
  const hashed = await mapWithConcurrency(intake, 8, async (file) => ({
    ...file,
    sha256: await hashFile(file.fullPath),
    fileStat: await stat(file.fullPath),
  }));
  const seenIntakeHashes = new Set();
  const retained = [];
  const duplicates = [];

  for (const item of hashed) {
    if (historyHashes.has(item.sha256)) {
      duplicates.push({ ...item, duplicateReason: 'matches existing or previously deleted history content' });
    } else if (historyNames.has(item.name.toLowerCase())) {
      // Generated filenames are the intake identity: a historical name is prior material even if re-exported.
      duplicates.push({ ...item, duplicateReason: 'matches a historical original filename' });
    } else if (seenIntakeHashes.has(item.sha256)) {
      duplicates.push({ ...item, duplicateReason: 'duplicate content within this intake' });
    } else {
      seenIntakeHashes.add(item.sha256);
      retained.push(item);
    }
  }

  const currentMaximum = Math.max(...(history.entries ?? []).map((entry) => entry.sequenceNumber ?? 0));
  if (currentMaximum !== 4978) throw new Error(`Expected current library to end at 04978; found ${currentMaximum}.`);
  retained.sort((left, right) =>
    sortKey(left.name).localeCompare(sortKey(right.name), undefined, { numeric: true })
    || left.name.localeCompare(right.name, undefined, { numeric: true })
  );
  const maximumSequence = currentMaximum + retained.length;
  const moves = retained.map((item, index) => {
    const sequenceNumber = currentMaximum + index + 1;
    const target = destination(sequenceNumber, maximumSequence);
    return {
      ...item,
      sequenceNumber,
      newBasename: `${padded(sequenceNumber)}${item.extension}`,
      newRelativePath: `${target.folder}/${padded(sequenceNumber)}${item.extension}`,
      folderBlock: `${padded(Number(target.folder.slice(5, 10)))}-${target.folder.slice(-5)}`,
    };
  });

  return { intakeCount: intake.length, duplicates, moves, maximumSequence };
}

async function main() {
  const history = JSON.parse(await readFile(HISTORY_PATH, 'utf8'));
  const plan = await buildPlan(history);
  const folders = [...new Set(plan.moves.map((item) => path.dirname(item.newRelativePath)))];

  console.log(`Mode: ${apply ? 'APPLY' : 'PREVIEW'}`);
  console.log(`Intake images: ${plan.intakeCount}`);
  console.log(`Proven duplicate content: ${plan.duplicates.length}`);
  console.log(`New unique images: ${plan.moves.length}`);
  console.log(`Sequence: 04979-${padded(plan.maximumSequence)}`);
  console.log(`Target folders: ${folders.join(' | ') || 'none'}`);

  if (!apply) return;

  const timestamp = new Date().toISOString();
  const slug = timestamp.replace(/[:.]/g, '-');
  const backupPath = `${HISTORY_PATH}.backup-before-intake-${slug}`;
  const manifestPath = path.join(KEEP_ROOT, `.aphelion-intake-${slug}.json`);
  const quarantine = path.join(KEEP_ROOT, `.aphelion-intake-${slug}`);
  await copyFile(HISTORY_PATH, backupPath);
  await writeFile(manifestPath, `${JSON.stringify({ timestamp, intakeFolder: INTAKE_FOLDER, plan }, null, 2)}\n`, 'utf8');
  await mkdir(quarantine);
  await mkdir(path.join(quarantine, 'duplicates'));
  for (const folder of folders) await mkdir(path.join(KEEP_ROOT, folder));

  for (const item of plan.duplicates) {
    await rename(item.fullPath, path.join(quarantine, 'duplicates', item.name));
  }
  for (const item of plan.moves) {
    await rename(item.fullPath, path.join(KEEP_ROOT, item.newRelativePath));
  }

  const entries = plan.moves.map((item) => ({
    renamedAt: timestamp,
    source: 'intake:00-new-canonical',
    oldRelativePath: item.relativePath,
    oldBasename: item.name,
    newRelativePath: item.newRelativePath,
    newBasename: item.newBasename,
    sha256: item.sha256,
    size: item.fileStat.size,
    mtimeMs: item.fileStat.mtimeMs,
    sequenceNumber: item.sequenceNumber,
    folderBlock: item.folderBlock,
  }));
  history.updatedAt = timestamp;
  history.entries = [...(history.entries ?? []), ...entries];
  await writeFile(HISTORY_PATH, `${JSON.stringify(history, null, 2)}\n`, 'utf8');
  await rm(quarantine, { recursive: true, force: false });

  console.log(`Sequenced ${entries.length} new images and removed ${plan.duplicates.length} proven duplicates.`);
  console.log(`History backup: ${backupPath}`);
  console.log(`Manifest: ${manifestPath}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
