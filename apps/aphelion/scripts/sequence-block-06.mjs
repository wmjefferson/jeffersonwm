import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, readFile, readdir, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const KEEP_ROOT = '\\\\JEFFERSHIZZLE-D\\Dotcoms E\\images\\keep';
const BLOCK_05_OLD = '05 - 04001-05000';
const BLOCK_05_NEW = '05 - 04001-04506';
const BLOCK_06 = '06 - 04507-04776';
const START = 4507;
const END = 4776;
const HISTORY_PATH = path.join(KEEP_ROOT, '.aphelion-rename-history.json');
const apply = process.argv.includes('--apply');
const expectedCount = END - START + 1;

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function stagingIndex(filename) {
  const temporary = /^\.aphelion-sequencing-\d+-(\d+)\.png$/i.exec(filename);
  if (temporary) return Number(temporary[1]);
  const numbered = /^(\d{5})\.png$/i.exec(filename);
  if (!numbered) return null;
  const number = Number(numbered[1]);
  return number >= START && number <= END ? number - START : null;
}

function hashFile(filePath) {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256');
    const stream = createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

async function renameWithRetry(from, to) {
  let lastError;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    try {
      await rename(from, to);
      return;
    } catch (error) {
      lastError = error;
      if (error?.code !== 'EBUSY' && error?.code !== 'EPERM') throw error;
      await sleep(250 * (attempt + 1));
    }
  }
  throw lastError;
}

async function main() {
  const blockPath = path.join(KEEP_ROOT, BLOCK_06);
  const files = (await readdir(blockPath, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === '.png')
    .map((entry) => ({ name: entry.name, path: path.join(blockPath, entry.name) }));
  if (files.length !== expectedCount) throw new Error(`Expected ${expectedCount} PNGs; found ${files.length}.`);

  const ordered = Array(expectedCount).fill(null);
  for (const file of files) {
    const index = stagingIndex(file.name);
    if (index === null || ordered[index]) throw new Error(`Invalid or duplicate recovery filename: ${file.name}`);
    ordered[index] = file;
  }
  if (ordered.some((file) => file === null)) throw new Error('One or more staging indexes are missing.');

  const completed = ordered.filter((file) => /^\d{5}\.png$/i.test(file.name)).length;
  console.log(`Mode: ${apply ? 'APPLY' : 'PREVIEW'}`);
  console.log(`Block PNGs: ${files.length}; completed: ${completed}; pending: ${files.length - completed}`);
  console.log(`Target sequence: ${START}-${END}`);
  if (!apply) return;

  const history = JSON.parse(await readFile(HISTORY_PATH, 'utf8'));
  const timestamp = new Date().toISOString();
  const backupPath = `${HISTORY_PATH}.backup-${timestamp.replace(/[:.]/g, '-')}`;
  await copyFile(HISTORY_PATH, backupPath);

  const recoveryEntries = [];
  for (const [index, file] of ordered.entries()) {
    const number = START + index;
    const targetName = `${String(number).padStart(5, '0')}.png`;
    const targetPath = path.join(blockPath, targetName);
    if (file.name !== targetName) await renameWithRetry(file.path, targetPath);
    const details = await stat(targetPath);
    recoveryEntries.push({
      renamedAt: timestamp,
      source: 'sequence:block-06-recovery',
      recoveryNote: 'Original filename was unavailable after an interrupted temporary-name pass.',
      oldRelativePath: null,
      oldBasename: null,
      newRelativePath: `${BLOCK_06}/${targetName}`,
      newBasename: targetName,
      sha256: await hashFile(targetPath),
      size: details.size,
      mtimeMs: details.mtimeMs,
      sequenceNumber: number,
      folderBlock: `${START}-${END}`,
    });
  }
  for (const entry of history.entries ?? []) {
    if (entry.newRelativePath?.startsWith(`${BLOCK_05_OLD}/`) && entry.sequenceNumber >= 4001 && entry.sequenceNumber <= 4506) {
      entry.newRelativePath = entry.newRelativePath.replace(`${BLOCK_05_OLD}/`, `${BLOCK_05_NEW}/`);
      entry.folderBlock = '4001-4506';
    }
  }
  history.updatedAt = timestamp;
  history.entries = [...(history.entries ?? []), ...recoveryEntries];
  await writeFile(HISTORY_PATH, `${JSON.stringify(history, null, 2)}\n`, 'utf8');
  console.log(`Sequenced ${recoveryEntries.length} PNGs. History backup: ${backupPath}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
