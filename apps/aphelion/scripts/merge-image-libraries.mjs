import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const KEEP_PARENT = 'C:\\Users\\wmjef\\Desktop\\Precious Box\\Keep';
const PROD_ROOT = path.join(KEEP_PARENT, 'keep-prod');
const CLEAN_ROOT = path.join(KEEP_PARENT, 'keep-clean');
const DEFAULT_TARGET = path.join(KEEP_PARENT, 'keep-merged');
const apply = process.argv.includes('--apply');
const targetIndex = process.argv.indexOf('--target');
const targetRoot = targetIndex >= 0 && process.argv[targetIndex + 1] ? process.argv[targetIndex + 1] : DEFAULT_TARGET;

function hashFile(filePath) {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256');
    const stream = createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

async function walkFiles(root) {
  const files = [];
  async function walk(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) await walk(fullPath);
      else if (entry.isFile()) files.push(fullPath);
    }
  }
  await walk(root);
  return files;
}

function relative(root, filePath) {
  return path.relative(root, filePath);
}

function conflictPath(relativePath, sha256) {
  const parsed = path.parse(relativePath);
  return path.join('__conflicts-from-clean', parsed.dir, `${parsed.name}--${sha256.slice(0, 12)}${parsed.ext}`);
}

async function main() {
  if (apply) {
    try {
      const contents = await readdir(targetRoot);
      if (contents.length > 0) throw new Error(`Target already exists and is not empty: ${targetRoot}`);
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
  }

  const [prodFiles, cleanFiles] = await Promise.all([walkFiles(PROD_ROOT), walkFiles(CLEAN_ROOT)]);
  const hashes = new Map();
  const usedTargets = new Set();
  const plan = [];
  let prodDuplicates = 0;
  let cleanDuplicates = 0;
  let cleanConflicts = 0;

  for (const sourcePath of prodFiles) {
    const sha256 = await hashFile(sourcePath);
    if (hashes.has(sha256)) {
      prodDuplicates += 1;
      continue;
    }
    const targetRelativePath = relative(PROD_ROOT, sourcePath);
    hashes.set(sha256, sourcePath);
    usedTargets.add(targetRelativePath.toLowerCase());
    plan.push({ sourcePath, source: 'keep-prod', sha256, targetRelativePath });
  }

  for (const sourcePath of cleanFiles) {
    const sha256 = await hashFile(sourcePath);
    if (hashes.has(sha256)) {
      cleanDuplicates += 1;
      continue;
    }
    const preferredRelativePath = relative(CLEAN_ROOT, sourcePath);
    const key = preferredRelativePath.toLowerCase();
    const targetRelativePath = usedTargets.has(key) ? conflictPath(preferredRelativePath, sha256) : preferredRelativePath;
    if (targetRelativePath !== preferredRelativePath) cleanConflicts += 1;
    hashes.set(sha256, sourcePath);
    usedTargets.add(targetRelativePath.toLowerCase());
    plan.push({ sourcePath, source: 'keep-clean', sha256, targetRelativePath });
  }

  console.log(`Mode: ${apply ? 'APPLY' : 'PREVIEW'}`);
  console.log(`keep-prod files scanned: ${prodFiles.length}`);
  console.log(`keep-clean files scanned: ${cleanFiles.length}`);
  console.log(`Byte-identical duplicates omitted from keep-prod: ${prodDuplicates}`);
  console.log(`Byte-identical duplicates omitted from keep-clean: ${cleanDuplicates}`);
  console.log(`Unique clean files with path conflicts: ${cleanConflicts}`);
  console.log(`Merged unique files: ${plan.length}`);
  console.log(`Target: ${targetRoot}`);
  if (!apply) return;

  for (const item of plan) {
    const destination = path.join(targetRoot, item.targetRelativePath);
    await mkdir(path.dirname(destination), { recursive: true });
    await copyFile(item.sourcePath, destination);
  }
  const report = {
    createdAt: new Date().toISOString(),
    sources: { keepProd: PROD_ROOT, keepClean: CLEAN_ROOT },
    totals: {
      prodFiles: prodFiles.length,
      cleanFiles: cleanFiles.length,
      prodDuplicates,
      cleanDuplicates,
      cleanConflicts,
      uniqueFiles: plan.length,
    },
    files: plan.map(({ sourcePath, source, sha256, targetRelativePath }) => ({
      source,
      sourceRelativePath: relative(source === 'keep-prod' ? PROD_ROOT : CLEAN_ROOT, sourcePath).replace(/\\/g, '/'),
      targetRelativePath: targetRelativePath.replace(/\\/g, '/'),
      sha256,
    })),
  };
  await writeFile(path.join(targetRoot, 'merge-report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(`Merged library created. Report: ${path.join(targetRoot, 'merge-report.json')}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
