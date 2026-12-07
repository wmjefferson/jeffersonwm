import { mkdir, readdir, rename } from 'node:fs/promises';
import path from 'node:path';

const KEEP_ROOT = '\\\\JEFFERSHIZZLE-D\\Dotcoms E\\images\\keep';
const CURRENT_BLOCK = path.join(KEEP_ROOT, '05 - 04001-05000');
const RENAMED_BLOCK = path.join(KEEP_ROOT, '05 - 04001-04506');
const NEW_ROOT = path.join(KEEP_ROOT, '00 - NEW');
const STAGING_START = 4507;
const apply = process.argv.includes('--apply');

async function filesIn(directory) {
  return (await readdir(directory, { withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => ({ name: entry.name, path: path.join(directory, entry.name) }));
}

async function main() {
  const numberedTail = (await filesIn(CURRENT_BLOCK)).filter((file) => {
    const match = /^(\d{5})\.png$/i.exec(file.name);
    return match && Number(match[1]) >= 4776;
  });
  const intake = await filesIn(NEW_ROOT);
  const incoming = [...numberedTail, ...intake];
  const stagingEnd = STAGING_START + incoming.length - 1;
  const stagingBlock = path.join(
    KEEP_ROOT,
    `06 - ${String(STAGING_START).padStart(5, '0')}-${String(stagingEnd).padStart(5, '0')}`,
  );
  const duplicateNames = incoming
    .map((file) => file.name.toLowerCase())
    .filter((name, index, names) => names.indexOf(name) !== index);

  console.log(`Mode: ${apply ? 'APPLY' : 'PREVIEW'}`);
  console.log(`Files staged from 05 at 04776+: ${numberedTail.length}`);
  console.log(`Files staged from 00 - NEW: ${intake.length}`);
  console.log(`New sequence range: ${String(STAGING_START).padStart(5, '0')}-${String(stagingEnd).padStart(5, '0')}`);
  console.log(`Duplicate destination filenames: ${new Set(duplicateNames).size}`);

  if (!apply) return;
  if (new Set(duplicateNames).size > 0) {
    throw new Error('Staging aborted because incoming files share destination names.');
  }

  await mkdir(stagingBlock, { recursive: false });
  for (const file of incoming) {
    await rename(file.path, path.join(stagingBlock, file.name));
  }
  await rename(CURRENT_BLOCK, RENAMED_BLOCK);
  console.log(`Moved ${incoming.length} file(s) into ${path.basename(stagingBlock)} and renamed folder 05.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
