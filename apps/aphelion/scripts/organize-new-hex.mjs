import { mkdir, readdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';

const SOURCE_ROOT = 'C:\\Users\\wmjef\\Desktop\\Precious Box\\Keep\\keep03cutfrom01';
const NEW_ROOT = '\\\\JEFFERSHIZZLE-D\\Dotcoms E\\images\\keep\\00 - NEW';
const LARGE_BLOCKS = new Set(['19e', '19f', '1a0', '1a1']);
const apply = process.argv.includes('--apply');

async function walkFiles(root) {
  const files = [];

  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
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

function blockFor(filename) {
  const sourceId = filename.split('.')[0].toLowerCase();
  const prefix = sourceId.slice(0, 3);
  return LARGE_BLOCKS.has(prefix) ? prefix : 'other';
}

async function main() {
  const sourceDirectories = (await readdir(SOURCE_ROOT, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && /^(33|34|35)\s*-/.test(entry.name))
    .map((entry) => path.join(SOURCE_ROOT, entry.name));
  const sourceNames = new Set();

  for (const directory of sourceDirectories) {
    for (const filePath of await walkFiles(directory)) {
      sourceNames.add(path.basename(filePath).toLowerCase());
    }
  }

  // Only direct intake files are processed; category folders remain stable on reruns.
  const intakeFiles = (await readdir(NEW_ROOT, { withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(NEW_ROOT, entry.name));
  const deletions = intakeFiles.filter((filePath) => sourceNames.has(path.basename(filePath).toLowerCase()));
  const remaining = intakeFiles.filter((filePath) => !sourceNames.has(path.basename(filePath).toLowerCase()));
  const groups = new Map(['19e', '19f', '1a0', '1a1', 'other'].map((name) => [name, []]));
  for (const filePath of remaining) {
    groups.get(blockFor(path.basename(filePath))).push(filePath);
  }

  console.log(`Mode: ${apply ? 'APPLY' : 'PREVIEW'}`);
  console.log(`Source folders scanned: ${sourceDirectories.length}`);
  console.log(`Direct files in 00 - NEW: ${intakeFiles.length}`);
  console.log(`Filename matches to delete from 33-35: ${deletions.length}`);
  for (const [name, files] of groups) {
    console.log(`${name}: ${files.length}`);
  }

  if (!apply) {
    return;
  }

  for (const filePath of deletions) {
    await rm(filePath);
  }
  for (const [name, files] of groups) {
    const destination = path.join(NEW_ROOT, name);
    await mkdir(destination, { recursive: true });
    for (const filePath of files) {
      await rename(filePath, path.join(destination, path.basename(filePath)));
    }
  }
  console.log(`Deleted ${deletions.length} source-name match(es) and organized ${remaining.length} remaining file(s).`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
