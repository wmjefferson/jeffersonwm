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
const VERIFIED_FOLDERS = [
  '01 - 00001-01000',
  '02 - 01001-02000',
  '03 - 02001-03000',
  '04 - 03001-04000',
  '05 - 04001-04776',
];
const SOURCE_FOLDERS = ['07 - 04777-04876', '08 - 04877-04978'];
const TARGET_FOLDER = '06 - 04777-04978';
const EXPECTED_TOTAL = 4978;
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

function relativePath(folder, name) {
  return `${folder}/${name}`;
}

async function imageFiles(folder) {
  const folderPath = path.join(KEEP_ROOT, folder);
  const entries = await readdir(folderPath, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && /^\d{5}\.(png|jpe?g|webp)$/i.test(entry.name))
    .sort((left, right) => left.name.localeCompare(right.name, undefined, { numeric: true }))
    .map((entry) => ({
      folder,
      name: entry.name,
      fullPath: path.join(folderPath, entry.name),
      sequenceNumber: Number(path.parse(entry.name).name),
      extension: path.extname(entry.name).toLowerCase(),
    }));
}

async function assertOnlyWindowsMetadata(folder) {
  const items = await readdir(path.join(KEEP_ROOT, folder), { recursive: true, withFileTypes: true });
  const unexpected = items.filter((item) => item.isFile() && item.name.toLowerCase() !== 'thumbs.db');
  if (unexpected.length) {
    throw new Error(`${folder} contains unexpected leftover file(s): ${unexpected.map((item) => item.name).join(', ')}`);
  }
}

async function buildPlan(history) {
  const existing = (await Promise.all(VERIFIED_FOLDERS.map(imageFiles))).flat();
  const incoming = (await Promise.all(SOURCE_FOLDERS.map(imageFiles))).flat();
  const all = [...existing, ...incoming].sort((left, right) => left.sequenceNumber - right.sequenceNumber);

  if (existing.length !== 4776 || incoming.length !== 202 || all.length !== EXPECTED_TOTAL) {
    throw new Error(`Expected 4776 existing plus 202 incoming images; found ${existing.length} plus ${incoming.length}.`);
  }
  for (let index = 0; index < all.length; index += 1) {
    if (all[index].sequenceNumber !== index + 1) throw new Error(`Expected ${String(index + 1).padStart(5, '0')} but found ${all[index].name}.`);
  }

  const historyByPath = new Map();
  for (const entry of history.entries ?? []) {
    if (entry.newRelativePath) historyByPath.set(entry.newRelativePath, entry);
  }

  const plan = [];
  for (const file of all) {
    const sha256 = await hashFile(file.fullPath);
    const fileStat = await stat(file.fullPath);
    const oldRelativePath = relativePath(file.folder, file.name);
    const previous = historyByPath.get(oldRelativePath);
    const incomingFile = SOURCE_FOLDERS.includes(file.folder);

    if (!incomingFile && (!previous || previous.sha256 !== sha256)) {
      throw new Error(`Verified history does not match ${oldRelativePath}.`);
    }

    const newRelativePath = incomingFile
      ? relativePath(TARGET_FOLDER, file.name)
      : oldRelativePath;
    plan.push({
      ...file,
      sha256,
      size: fileStat.size,
      mtimeMs: fileStat.mtimeMs,
      oldRelativePath,
      newRelativePath,
      oldBasename: incomingFile ? null : previous.oldBasename ?? null,
      source: incomingFile ? 'sequence:block-06-current' : previous.source,
      recoveryNote: incomingFile
        ? 'No compatible prior hash record existed; retained the verified current file as the canonical record.'
        : previous.recoveryNote,
    });
  }
  return plan;
}

function canonicalEntries(plan, timestamp) {
  return plan.map((item) => ({
    renamedAt: timestamp,
    source: item.source,
    recoveryNote: item.recoveryNote,
    oldRelativePath: item.oldBasename ? item.oldRelativePath : null,
    oldBasename: item.oldBasename,
    newRelativePath: item.newRelativePath,
    newBasename: item.name,
    sha256: item.sha256,
    size: item.size,
    mtimeMs: item.mtimeMs,
    sequenceNumber: item.sequenceNumber,
    folderBlock: item.sequenceNumber <= 4776
      ? `${String(Math.floor((item.sequenceNumber - 1) / 1000) * 1000 + 1).padStart(5, '0')}-${String(Math.min(Math.ceil(item.sequenceNumber / 1000) * 1000, 4776)).padStart(5, '0')}`
      : '04777-04978',
  }));
}

async function main() {
  const history = JSON.parse(await readFile(HISTORY_PATH, 'utf8'));
  const plan = await buildPlan(history);
  const incoming = plan.filter((item) => SOURCE_FOLDERS.includes(item.folder));

  console.log(`Mode: ${apply ? 'APPLY' : 'PREVIEW'}`);
  console.log(`Current canonical images: ${plan.length}`);
  console.log(`Move: ${incoming.length} images from 07-08 to ${TARGET_FOLDER}`);
  console.log(`History: ${history.entries?.length ?? 0} entries -> ${plan.length} canonical current-file entries`);

  if (!apply) return;

  const timestamp = new Date().toISOString();
  const slug = timestamp.replace(/[:.]/g, '-');
  const backupPath = `${HISTORY_PATH}.backup-before-07-08-merge-${slug}`;
  const manifestPath = path.join(KEEP_ROOT, `.aphelion-combine-07-08-${slug}.json`);
  await copyFile(HISTORY_PATH, backupPath);
  await writeFile(manifestPath, `${JSON.stringify({ timestamp, sourceFolders: SOURCE_FOLDERS, targetFolder: TARGET_FOLDER, plan }, null, 2)}\n`, 'utf8');

  await mkdir(path.join(KEEP_ROOT, TARGET_FOLDER));
  for (const item of incoming) {
    await rename(item.fullPath, path.join(KEEP_ROOT, item.newRelativePath));
  }
  for (const folder of SOURCE_FOLDERS) {
    await assertOnlyWindowsMetadata(folder);
    await rm(path.join(KEEP_ROOT, folder), { recursive: true, force: false });
  }

  const compactHistory = {
    app: history.app,
    createdAt: history.createdAt,
    updatedAt: timestamp,
    deletions: history.deletions ?? [],
    entries: canonicalEntries(plan, timestamp),
  };
  await writeFile(HISTORY_PATH, `${JSON.stringify(compactHistory, null, 2)}\n`, 'utf8');
  console.log(`Moved ${incoming.length} images and wrote ${compactHistory.entries.length} canonical history entries.`);
  console.log(`History backup: ${backupPath}`);
  console.log(`Manifest: ${manifestPath}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
