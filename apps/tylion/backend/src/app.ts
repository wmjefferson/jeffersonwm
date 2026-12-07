import express from 'express';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collections, resolvePrefix, resolveObjectKey } from './policy.js';
import { listFiles, objectLink } from './storage.js';
import { getAuthStatus, canReadCollection, hasAppAccess, loginURL, logoutSession } from './auth.js';
import type { AuthStatus } from './auth.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const version = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).version;
type Dependencies = { auth?:typeof getAuthStatus; logout?:typeof logoutSession; list?:typeof listFiles; link?:typeof objectLink; frontendDirectory?:string };

export function createApp(dependencies:Dependencies = {}) {
  const app = express();
  const auth = dependencies.auth || getAuthStatus;
  const logout = dependencies.logout || logoutSession;
  const list = dependencies.list || listFiles;
  const link = dependencies.link || objectLink;
  app.disable('x-powered-by');
  app.use((req,res,next) => {
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cache-Control','no-store');
    if(req.path.startsWith('/api/'))res.setHeader('Vary','Cookie, Origin');
    const origin=req.headers.origin;
    if(origin&&origin===process.env.TYLION_ORIGIN){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Access-Control-Allow-Credentials','true');}
    if(origin&&origin!==process.env.TYLION_ORIGIN&&req.path.startsWith('/api/'))return res.status(403).json({error:'Origin not allowed'});
    if(req.headers['sec-fetch-site']==='cross-site'&&req.path.startsWith('/api/'))return res.status(403).json({error:'Cross-site request denied'});
    if(req.method==='OPTIONS'){res.setHeader('Access-Control-Allow-Methods','GET, OPTIONS');return res.sendStatus(204);}
    next();
  });
  app.get('/api/health',(_req,res)=>res.json({product:'Tylion',version,status:'ok',stage:'read-only',storage:process.env.TYLION_STORAGE==='b2'?'b2':'off'}));
  app.get('/api/auth/login',(_req,res)=>{
    try{return res.redirect(303,loginURL());}catch{return res.status(503).json({error:'Sign-in configuration is unavailable'});}
  });
  app.get('/api/auth/status',async(req,res)=>{
    const status=await auth(req);
    res.json({user:status.user?{username:status.user.username,displayName:status.user.displayName}:null,hasAppAccess:hasAppAccess(status.user),available:status.available,localDevelopment:process.env.NODE_ENV!=='production'});
  });
  app.post('/api/auth/logout',async(req,res)=>{
    if(!process.env.TYLION_ORIGIN||req.headers.origin!==process.env.TYLION_ORIGIN)return res.status(403).json({error:'Origin not allowed'});
    try{
      const cookies=await logout(req);
      if(cookies.length)res.setHeader('Set-Cookie',cookies);
      return res.json({ok:true});
    }catch{return res.status(503).json({error:'Unable to sign out. Please try again.'});}
  });
  app.get('/api/collections',async(req,res)=>{
    const status=await auth(req);
    res.json({session:{user:status.user?{username:status.user.username,displayName:status.user.displayName}:null,hasAppAccess:hasAppAccess(status.user),available:status.available,localDevelopment:process.env.NODE_ENV!=='production'},collections:collections.filter(c=>c.visibility==='public'||(status.available&&canReadCollection(status.user,c))).map(c=>({id:c.id,name:c.name,visibility:c.visibility,description:c.description,locked:false}))});
  });
  function deny(status:AuthStatus,res:express.Response){
    if(!status.available)return res.status(503).json({error:'Sign-in service is unavailable. Private access is paused.'});
    if(!status.user)return res.status(401).json({error:'Sign in with your JeffersonWM account to access this collection.'});
    return res.status(403).json({error:'Your account does not have permission for this collection.'});
  }
  app.get('/api/files',async(req,res)=>{
    const collection=collections.find(c=>c.id===req.query.collection);
    if(!collection)return res.status(404).json({error:'Collection not found'});
    if(collection.visibility==='private'){
      const status=await auth(req);if(!status.available||!canReadCollection(status.user,collection))return deny(status,res);
    }
    let prefix:string;
    try{prefix=resolvePrefix(collection,req.query.prefix);}catch{return res.status(400).json({error:'Invalid folder'});}
    const cursor=typeof req.query.cursor==='string'?req.query.cursor:undefined;
    if(cursor&&cursor.length>4096)return res.status(400).json({error:'Invalid page cursor'});
    if(process.env.TYLION_STORAGE!=='b2')return res.json({entries:[],nextCursor:null,notice:'Storage is off. Enable the read-only B2 connection when ready.'});
    try{return res.json(await list(collection,prefix,cursor));}catch{return res.status(503).json({error:'Storage is unavailable. Check the server configuration.'});}
  });
  app.get('/api/file-link',async(req,res)=>{
    const collection=collections.find(c=>c.id===req.query.collection);
    if(!collection)return res.status(404).json({error:'Collection not found'});
    if(collection.visibility==='private'){
      const status=await auth(req);if(!status.available||!canReadCollection(status.user,collection))return deny(status,res);
    }
    let key:string;
    try{key=resolveObjectKey(collection,req.query.key);}catch{return res.status(400).json({error:'Invalid object'});}
    if(process.env.TYLION_STORAGE!=='b2')return res.status(503).json({error:'Storage is off'});
    try{return res.json(await link(collection,key,req.query.preview==='1'));}catch{return res.status(503).json({error:'File access is unavailable'});}
  });
  app.use('/api',(_req,res)=>res.status(404).json({error:'Not found'}));
  // Source builds and packaged releases deliberately have different static paths.
  const builtFrontend=path.join(root,'frontend','dist');
  const packagedFrontend=path.join(root,'frontend');
  const frontend=dependencies.frontendDirectory||(existsSync(path.join(builtFrontend,'index.html'))?builtFrontend:existsSync(path.join(packagedFrontend,'assets'))?packagedFrontend:path.join(root,'frontend-build-missing'));
  if(existsSync(path.join(frontend,'index.html'))){
    app.use(express.static(frontend,{dotfiles:'deny',index:false,setHeaders(res,file){
      res.setHeader('Cache-Control',file.includes(path.sep+'assets'+path.sep)?'public, max-age=31536000, immutable':'no-cache');
      res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https://*.backblazeb2.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'");
    }}));
    app.get('/',(_req,res)=>res.sendFile(path.join(frontend,'index.html'),{headers:{'Cache-Control':'no-cache','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https://*.backblazeb2.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'"}}));
  }
  app.use((_req,res)=>res.status(404).json({error:'Not found'}));
  return app;
}
