import { access, mkdir, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.avif', '.tif', '.tiff']);
const LIBRARY = '\\\\JEFFERSHIZZLE-D\\Dotcoms E\\images\\keep';
const SOURCE = 'C:\\Users\\wmjef\\Desktop\\Precious Box\\Keep\\keep03cutfrom01';
const HISTORY_FILE = '.aphelion-rename-history.json';
const PROTECTED_PREFIXES = ['00 - ai/', '00 - aphelion/', '10 - metro'];
const START_SEQUENCE = 4776;
const BLOCK_SIZE = 1000;
const DIGITS = 5;

function hasArg(name) {
  return process.argv.includes(name);
}

function normalized(value) {
  return value.replace(/\\/g, '/').toLowerCase();
}

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function walkImages(root) {
  const files = [];

  async function walk(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
        files.push(fullPath);
      }
    }
  }

  await walk(root);
  return files;
}

function isProtected(relativePath) {
  const value = normalized(relativePath);
  return PROTECTED_PREFIXES.some((prefix) => value.startsWith(prefix));
}

function folderFor(sequence) {
  const block = Math.ceil(sequence / BLOCK_SIZE);
  const start = (block - 1) * BLOCK_SIZE + 1;
  const end = block * BLOCK_SIZE;
  return `${String(block).padStart(2, '0')} - ${String(start).padStart(DIGITS, '0')}-${String(end).padStart(DIGITS, '0')}`;
}

function filenameFor(sequence, extension) {
  return `${String(sequence).padStart(DIGITS, '0')}${extension.toLowerCase()}`;
}

async function main() {
  const apply = hasArg('--apply');
  const historyPath = path.join(LIBRARY, HISTORY_FILE);
  const history = JSON.parse(await (await import('node:fs/promises')).readFile(historyPath, 'utf8'));
  const latestImport = history.entries.reduce((latest, entry) => Math.max(latest, new Date(entry.renamedAt).getTime()), 0);
  const latestEntries = history.entries
    .filter((entry) => new Date(entry.renamedAt).getTime() === latestImport)
    .sort((left, right) => left.sequenceNumber - right.sequenceNumber);

  const sourceNames = new Set((await walkImages(SOURCE)).map((filePath) => path.basename(filePath).toLowerCase()));
  const presentEntries = [];
  for (const entry of latestEntries) {
    const currentPath = path.join(LIBRARY, entry.newRelativePath.replace(/\//g, '\\'));
    if (await exists(currentPath)) {
      presentEntries.push({ entry, currentPath, protected: isProtected(entry.newRelativePath) });
    }
  }

  const deletions = presentEntries.filter(({ entry, protected: protectedFile }) => !protectedFile && sourceNames.has(entry.oldBasename.toLowerCase()));
  const resequence = presentEntries
    .filter(({ entry, protected: protectedFile }) => !protectedFile && !sourceNames.has(entry.oldBasename.toLowerCase()))
    .sort((left, right) => left.entry.sequenceNumber - right.entry.sequenceNumber);
  const protectedCount = presentEntries.filter((item) => item.protected).length;
  const plan = resequence.map((item, index) => {
    const sequenceNumber = START_SEQUENCE + index;
    const extension = path.extname(item.currentPath);
    const targetDirectory = folderFor(sequenceNumber);
    const newBasename = filenameFor(sequenceNumber, extension);
    return {
      ...item,
      sequenceNumber,
      targetDirectory,
      newBasename,
      newRelativePath: `${targetDirectory}/${newBasename}`,
      targetPath: path.join(LIBRARY, targetDirectory, newBasename),
    };
  });

  console.log(`Mode: ${apply ? 'APPLY' : 'PREVIEW'}`);
  console.log(`Latest batch: ${new Date(latestImport).toISOString()}`);
  console.log(`Latest files present: ${presentEntries.length}`);
  console.log(`Protected files kept in place: ${protectedCount}`);
  console.log(`Delete source-name matches outside protected folders: ${deletions.length}`);
  console.log(`Resequence nonduplicates outside protected folders: ${plan.length}`);
  console.log(`Resequence range: ${plan.length ? `${plan[0].sequenceNumber}-${plan.at(-1).sequenceNumber}` : 'none'}`);
  console.log(`History entries after apply: ${history.entries.length - deletions.length}`);

  if (!apply) {
    for (const item of plan.slice(0, 8)) {
      console.log(`  KEEP ${item.entry.oldBasename} -> ${item.newRelativePath}`);
    }
    for (const item of deletions.slice(0, 8)) {
      console.log(`  DELETE ${item.entry.oldBasename} -> ${item.entry.newRelativePath}`);
    }
    return;
  }

  for (const item of deletions) {
    await rm(item.currentPath);
  }

  const staged = [];
  for (const item of plan) {
    const temporaryPath = path.join(path.dirname(item.currentPath), `.aphelion-resequence-${Date.now()}-${Math.random().toString(36).slice(2)}-${path.basename(item.currentPath)}`);
    await rename(item.currentPath, temporaryPath);
    staged.push({ ...item, temporaryPath });
  }

  for (const item of staged) {
    await mkdir(path.dirname(item.targetPath), { recursive: true });
    if (await exists(item.targetPath)) {
      throw new Error(`Refusing to overwrite existing file: ${item.targetPath}`);
    }
    await rename(item.temporaryPath, item.targetPath);
    Object.assign(item.entry, {
      previousRelativePath: item.entry.newRelativePath,
      previousBasename: item.entry.newBasename,
      newRelativePath: item.newRelativePath,
      newBasename: item.newBasename,
      sequenceNumber: item.sequenceNumber,
      folderBlock: `${String((Math.ceil(item.sequenceNumber / BLOCK_SIZE) - 1) * BLOCK_SIZE + 1).padStart(DIGITS, '0')}-${String(Math.ceil(item.sequenceNumber / BLOCK_SIZE) * BLOCK_SIZE).padStart(DIGITS, '0')}`,
      resequencedAt: new Date().toISOString(),
    });
  }

  const deletedAt = new Date().toISOString();
  history.deletions = [
    ...(Array.isArray(history.deletions) ? history.deletions : []),
    ...deletions.map(({ entry }) => ({ ...entry, deletedAt, deletionReason: 'source-name-present-in-keep03cutfrom01' })),
  ];
  const deletedEntries = new Set(deletions.map(({ entry }) => entry));
  history.entries = history.entries.filter((entry) => !deletedEntries.has(entry));
  history.updatedAt = deletedAt;
  await writeFile(historyPath, `${JSON.stringify(history, null, 2)}\n`, 'utf8');
  console.log(`Deleted ${deletions.length}; resequenced ${plan.length}; manifest updated.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
