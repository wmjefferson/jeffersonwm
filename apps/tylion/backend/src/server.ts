import dotenv from 'dotenv';
import { createApp } from './app.js';
import { fileURLToPath } from 'node:url';
dotenv.config({path:fileURLToPath(new URL('../../.env',import.meta.url)),quiet:true});
const host=process.env.HOST||'127.0.0.1';
const port=Number(process.env.PORT||8170);
if(!Number.isInteger(port)||port<1||port>65535)throw new Error('Invalid PORT');
if(process.env.NODE_ENV==='production'){
  const origin=new URL(process.env.TYLION_ORIGIN||'');
  if(origin.protocol!=='https:'&&!(origin.protocol==='http:'&&['127.0.0.1','localhost'].includes(origin.hostname)))throw new Error('Production origin must use HTTPS');
}
const server=createApp().listen(port,host,()=>console.log(`Tylion API listening on http://${host}:${port}`));
for(const signal of ['SIGTERM','SIGINT'] as const)process.on(signal,()=>server.close(()=>process.exit(0)));
