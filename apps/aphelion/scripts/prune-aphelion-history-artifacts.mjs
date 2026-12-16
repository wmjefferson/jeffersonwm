import { access, rm } from 'node:fs/promises';
import path from 'node:path';

const KEEP_ROOT = '\\\\JEFFERSHIZZLE-D\\Dotcoms E\\images\\keep';
const SUPERSEDED_ARTIFACTS = [
  '.aphelion-rename-history.json.backup-2026-11-09T00-47-59-724Z',
  '.aphelion-rename-history.json.backup-2026-11-09T00-54-36-442Z',
  '.aphelion-rename-history.json.backup-2026-11-14T03-20-03-260Z',
  '.aphelion-rename-history.json.backup-2026-11-28T02-08-55-603Z',
  '.aphelion-rename-history.json.backup-2026-12-07T05-06-31-883Z',
  '.aphelion-rename-history.json.backup-finalize-2026-12-07T05-06-31-883Z',
  '.aphelion-resequence-01-06-2026-12-07T05-06-31-883Z.json',
];

async function main() {
  const targets = SUPERSEDED_ARTIFACTS.map((name) => path.join(KEEP_ROOT, name));
  if (targets.some((target) => path.dirname(target) !== KEEP_ROOT)) {
    throw new Error('Refusing to delete a path outside the image library root.');
  }
  await Promise.all(targets.map((target) => access(target)));
  await Promise.all(targets.map((target) => rm(target)));
  console.log(`Removed ${targets.length} superseded Aphelion history artifacts.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
