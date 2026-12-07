import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const KEEP_ROOT = '\\\\JEFFERSHIZZLE-D\\Dotcoms E\\images\\keep';
const HISTORY_PATH = path.join(KEEP_ROOT, '.aphelion-rename-history.json');
const manifestArg = process.argv.find((value) => value.startsWith('--manifest='));
const cleanupOnly = process.argv.includes('--cleanup-temp');

if (!manifestArg) {
  throw new Error('Provide the interrupted-run manifest with --manifest=<absolute path>.');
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

async function main() {
  const manifestPath = manifestArg.slice('--manifest='.length);
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const history = JSON.parse(await readFile(HISTORY_PATH, 'utf8'));
  const plan = manifest.plan ?? [];
  const temporaryRoot = path.join(KEEP_ROOT, path.basename(manifestPath, '.json'));

  if (cleanupOnly) {
    const residue = await readdir(temporaryRoot, { recursive: true, withFileTypes: true });
    const unexpected = residue.filter((entry) => entry.isFile() && entry.name.toLowerCase() !== 'thumbs.db');
    if (unexpected.length) {
      throw new Error(`Refusing cleanup because ${unexpected.length} unexpected file(s) remain in ${temporaryRoot}.`);
    }
    await rm(temporaryRoot, { recursive: true, force: false });
    console.log(`Removed verified temporary residue: ${temporaryRoot}`);
    return;
  }

  if (plan.length !== 4776) throw new Error(`Expected 4776 planned images; found ${plan.length}.`);
  if (history.entries?.some((entry) => entry.renamedAt === manifest.timestamp && entry.source === 'resequence:historical-filename-best-guess')) {
    throw new Error('This manifest has already been finalized in the rename history.');
  }

  const targetPaths = new Set();
  for (const item of plan) {
    if (targetPaths.has(item.newRelativePath)) throw new Error(`Duplicate destination: ${item.newRelativePath}`);
    targetPaths.add(item.newRelativePath);
    const targetPath = path.join(KEEP_ROOT, item.newRelativePath);
    const targetStat = await stat(targetPath);
    if (!targetStat.isFile()) throw new Error(`Destination is not a file: ${item.newRelativePath}`);
    if ((await hashFile(targetPath)) !== item.sha256) throw new Error(`Hash mismatch: ${item.newRelativePath}`);
  }

  const backupPath = `${HISTORY_PATH}.backup-finalize-${manifest.timestamp.replace(/[:.]/g, '-')}`;
  await copyFile(HISTORY_PATH, backupPath);
  const entries = plan.map((item) => ({
    renamedAt: manifest.timestamp,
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

  history.updatedAt = new Date().toISOString();
  history.entries = [...(history.entries ?? []), ...entries];
  await writeFile(HISTORY_PATH, `${JSON.stringify(history, null, 2)}\n`, 'utf8');

  const residue = await readdir(temporaryRoot, { recursive: true, withFileTypes: true });
  if (residue.some((entry) => entry.isFile() && entry.name.toLowerCase() !== 'thumbs.db')) {
    throw new Error(`History finalized, but manual review is required for unexpected temporary residue in ${temporaryRoot}.`);
  }
  await rm(temporaryRoot, { recursive: true, force: false });
  console.log(`Finalized ${entries.length} history entries.`);
  console.log(`History backup: ${backupPath}`);
  console.log(`Removed temporary residue: ${temporaryRoot}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
