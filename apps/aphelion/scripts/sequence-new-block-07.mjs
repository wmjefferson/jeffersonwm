import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, mkdir, readFile, readdir, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const KEEP_ROOT = '\\\\JEFFERSHIZZLE-D\\Dotcoms E\\images\\keep';
const INTAKE_FOLDER = '00 - NEW';
const BLOCK_FOLDER = '07 - 04777-04876';
const START = 4777;
const END = 4876;
const HISTORY_PATH = path.join(KEEP_ROOT, '.aphelion-rename-history.json');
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

async function main() {
  const intakePath = path.join(KEEP_ROOT, INTAKE_FOLDER);
  const blockPath = path.join(KEEP_ROOT, BLOCK_FOLDER);
  const files = (await readdir(intakePath, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === '.png')
    .map((entry) => ({ name: entry.name, path: path.join(intakePath, entry.name) }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
  const expectedCount = END - START + 1;

  if (files.length !== expectedCount) {
    throw new Error(`Expected ${expectedCount} reviewed PNGs in ${INTAKE_FOLDER}; found ${files.length}.`);
  }

  console.log(`Mode: ${apply ? 'APPLY' : 'PREVIEW'}`);
  console.log(`Intake PNGs: ${files.length}`);
  console.log(`Target folder: ${BLOCK_FOLDER}`);
  console.log(`Target sequence: ${START}-${END}`);
  console.log(`First: ${files[0].name} -> ${String(START).padStart(5, '0')}.png`);
  console.log(`Last: ${files.at(-1).name} -> ${String(END).padStart(5, '0')}.png`);
  if (!apply) return;

  try {
    await readdir(blockPath);
    throw new Error(`Refusing to sequence into an existing folder: ${blockPath}`);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }

  const history = JSON.parse(await readFile(HISTORY_PATH, 'utf8'));
  const timestamp = new Date().toISOString();
  const backupPath = `${HISTORY_PATH}.backup-${timestamp.replace(/[:.]/g, '-')}`;
  await copyFile(HISTORY_PATH, backupPath);
  await mkdir(blockPath, { recursive: false });

  const temporaryMoves = files.map((file, index) => ({
    ...file,
    sequenceNumber: START + index,
    targetName: `${String(START + index).padStart(5, '0')}.png`,
    temporaryPath: path.join(blockPath, `.aphelion-sequencing-${Date.now()}-${index}.png`),
  }));
  for (const move of temporaryMoves) {
    await rename(move.path, move.temporaryPath);
  }

  const entries = [];
  for (const move of temporaryMoves) {
    const targetPath = path.join(blockPath, move.targetName);
    await rename(move.temporaryPath, targetPath);
    const details = await stat(targetPath);
    entries.push({
      renamedAt: timestamp,
      source: 'sequence:block-07',
      intakeFolder: INTAKE_FOLDER,
      oldRelativePath: `${INTAKE_FOLDER}/${move.name}`,
      oldBasename: move.name,
      newRelativePath: `${BLOCK_FOLDER}/${move.targetName}`,
      newBasename: move.targetName,
      sha256: await hashFile(targetPath),
      size: details.size,
      mtimeMs: details.mtimeMs,
      sequenceNumber: move.sequenceNumber,
      folderBlock: `${START}-${END}`,
    });
  }
  history.updatedAt = timestamp;
  history.entries = [...(history.entries ?? []), ...entries];
  await writeFile(HISTORY_PATH, `${JSON.stringify(history, null, 2)}\n`, 'utf8');
  console.log(`Sequenced ${entries.length} PNGs. History backup: ${backupPath}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
