import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
const cwd=fileURLToPath(new URL('../',import.meta.url));
if(existsSync(fileURLToPath(new URL('../ARCHIVED',import.meta.url)))){console.error('Tylion is archived. Read docs/ARCHIVED.md before explicitly restoring development.');process.exit(1);}
const children=[spawn(process.execPath,['--import','tsx','backend/src/server.ts'],{cwd,stdio:'inherit'}),spawn(process.execPath,['node_modules/vite/bin/vite.js','frontend','--config','frontend/vite.config.ts'],{cwd,stdio:'inherit'})];
let stopping=false;
function stop(code=0){if(stopping)return;stopping=true;for(const child of children)child.kill();process.exitCode=code;}
for(const child of children){child.on('error',()=>stop(1));child.on('exit',code=>{if(!stopping)stop(code||0);});}
process.on('SIGINT',()=>stop());process.on('SIGTERM',()=>stop());
