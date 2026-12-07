import { existsSync, mkdirSync, readFileSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(path.join(appRoot, 'package.json'), 'utf8'));
const distDir = path.join(appRoot, 'dist');

if (!existsSync(distDir)) {
  mkdirSync(distDir, { recursive: true });
}

const versionZip = path.join(distDir, `gazillions-v${pkg.version}.zip`);
const latestZip = path.join(distDir, 'gazillions.zip');

const filesToInclude = [
  'manifest.json',
  'background.js',
  'page-context.js',
  'queue.html',
  'queue.css',
  'queue.js',
  'assets',
  'ICON.jpg',
  'README.md',
];

console.log(`[gazillions] Packaging v${pkg.version} into ${path.basename(versionZip)}...`);

if (process.platform === 'win32') {
  const items = filesToInclude.map((f) => `'${path.join(appRoot, f)}'`).join(',');
  const psCmd = `Compress-Archive -Path ${items} -DestinationPath '${versionZip}' -Force; Copy-Item -Path '${versionZip}' -Destination '${latestZip}' -Force`;
  const result = spawnSync('powershell.exe', ['-NoProfile', '-Command', psCmd], { stdio: 'inherit' });
  if (result.status === 0) {
    console.log(`[gazillions] Successfully packaged ${path.basename(versionZip)} and ${path.basename(latestZip)}`);
  } else {
    process.exit(result.status || 1);
  }
} else {
  spawnSync('zip', ['-r', versionZip, ...filesToInclude], { cwd: appRoot, stdio: 'inherit' });
  copyFileSync(versionZip, latestZip);
  console.log(`[gazillions] Successfully packaged ${path.basename(versionZip)} and ${path.basename(latestZip)}`);
}
