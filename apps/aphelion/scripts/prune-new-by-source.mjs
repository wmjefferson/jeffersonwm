import { readdir, rm } from 'node:fs/promises';
import path from 'node:path';

const DEFAULT_SOURCE_ROOT = 'C:\\Users\\wmjef\\Desktop\\Precious Box\\Keep\\keep03cutfrom01';
const NEW_ROOT = '\\\\JEFFERSHIZZLE-D\\Dotcoms E\\images\\keep\\00 - NEW';
const apply = process.argv.includes('--apply');
const allFolders = process.argv.includes('--all-folders');
const sourceArgument = process.argv.indexOf('--source');
const SOURCE_ROOT = sourceArgument >= 0 && process.argv[sourceArgument + 1]
  ? process.argv[sourceArgument + 1]
  : DEFAULT_SOURCE_ROOT;

async function walkFiles(root) {
  const files = [];

  async function walk(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile()) {
        files.push(fullPath);
      }
    }
  }

  await walk(root);
  return files;
}

async function main() {
  const sourceDirectories = (await readdir(SOURCE_ROOT, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && (allFolders || /^(0[1-9]|[12][0-9]|3[0-2])\s*-/.test(entry.name)))
    .map((entry) => path.join(SOURCE_ROOT, entry.name));
  const sourceNames = new Set();

  for (const directory of sourceDirectories) {
    for (const filePath of await walkFiles(directory)) {
      sourceNames.add(path.basename(filePath).toLowerCase());
    }
  }

  const newFiles = await walkFiles(NEW_ROOT);
  const matches = newFiles.filter((filePath) => sourceNames.has(path.basename(filePath).toLowerCase()));

  console.log(`Mode: ${apply ? 'APPLY' : 'PREVIEW'}`);
  console.log(`Reference source: ${SOURCE_ROOT}`);
  console.log(`Source scope: ${allFolders ? 'all top-level folders' : '01-32 top-level folders'}`);
  console.log(`Source folders scanned: ${sourceDirectories.length}`);
  console.log(`Unique source filenames: ${sourceNames.size}`);
  console.log(`Files in 00 - NEW: ${newFiles.length}`);
  console.log(`Filename matches to remove: ${matches.length}`);
  console.log(`Files remaining after removal: ${newFiles.length - matches.length}`);

  if (!apply) {
    for (const filePath of matches.slice(0, 12)) {
      console.log(`  DELETE ${path.basename(filePath)}`);
    }
    return;
  }

  for (const filePath of matches) {
    await rm(filePath);
  }
  console.log(`Removed ${matches.length} matching file(s) from 00 - NEW.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
