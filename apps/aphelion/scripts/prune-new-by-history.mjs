import { access, readFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';

const KEEP_ROOT = '\\\\JEFFERSHIZZLE-D\\Dotcoms E\\images\\keep';
const NEW_ROOT = path.join(KEEP_ROOT, '00 - NEW');
const HISTORY_PATH = path.join(KEEP_ROOT, '.aphelion-rename-history.json');
const apply = process.argv.includes('--apply');

async function pathExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const history = JSON.parse(await readFile(HISTORY_PATH, 'utf8'));
  const sequencedOriginalNames = new Set();
  let staleHistoryEntries = 0;

  for (const entry of history.entries ?? []) {
    if (!entry.oldBasename || !entry.newRelativePath) continue;
    const sequencedPath = path.join(KEEP_ROOT, ...entry.newRelativePath.split('/'));
    if (await pathExists(sequencedPath)) {
      sequencedOriginalNames.add(entry.oldBasename.toLowerCase());
    } else {
      staleHistoryEntries += 1;
    }
  }

  // Direct intake files only: folders such as "99 - Other" remain out of scope.
  const intakeFiles = (await readdir(NEW_ROOT, { withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(NEW_ROOT, entry.name));
  const duplicates = intakeFiles.filter((filePath) =>
    sequencedOriginalNames.has(path.basename(filePath).toLowerCase()),
  );

  console.log(`Mode: ${apply ? 'APPLY' : 'PREVIEW'}`);
  console.log(`Direct files in 00 - NEW: ${intakeFiles.length}`);
  console.log(`Current sequenced original titles in history: ${sequencedOriginalNames.size}`);
  console.log(`Stale history records ignored: ${staleHistoryEntries}`);
  console.log(`Intake files sharing a sequenced original title: ${duplicates.length}`);

  if (!apply) return;

  for (const filePath of duplicates) {
    await rm(filePath);
  }
  console.log(`Deleted ${duplicates.length} duplicate intake file(s).`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
