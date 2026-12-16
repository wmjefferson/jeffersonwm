import { readdir, rm } from 'node:fs/promises';
import path from 'node:path';

const KEEP_ROOT = '\\\\JEFFERSHIZZLE-D\\Dotcoms E\\images\\keep';
const SUPERSEDED_PATTERNS = [
  /^\.aphelion-(combine|intake|last-intake-repair)-.+\.json$/,
  /^\.aphelion-rename-history\.json\.backup-/,
];

async function main() {
  const entries = await readdir(KEEP_ROOT, { withFileTypes: true });
  const targets = entries
    .filter((entry) => entry.isFile() && SUPERSEDED_PATTERNS.some((pattern) => pattern.test(entry.name)))
    .map((entry) => path.join(KEEP_ROOT, entry.name));
  await Promise.all(targets.map((target) => rm(target)));
  console.log(`Removed ${targets.length} superseded Aphelion metadata file(s).`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
