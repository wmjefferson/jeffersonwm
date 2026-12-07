import { spawnSync } from 'node:child_process';
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
for(const args of [['node_modules/typescript/bin/tsc','-p','backend/tsconfig.json'],['node_modules/vite/bin/vite.js','build','frontend','--config','frontend/vite.config.ts']]){
  const result=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit'});if(result.status!==0)process.exit(result.status||1);
}
const pkg=JSON.parse(readFileSync(path.join(root,'package.json'),'utf8'));
const manifest={product:'Tylion',version:pkg.version,builtAt:new Date().toISOString(),stage:'foundation'};
mkdirSync(path.join(root,'frontend/dist'),{recursive:true});writeFileSync(path.join(root,'frontend/dist/version.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(`Tylion v${pkg.version} built. No deployment performed.`);
