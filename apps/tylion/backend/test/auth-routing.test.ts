import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createApp} from '../src/app.js';
import {centralCookie,normalizeUser,canReadCollection,type AuthUser} from '../src/auth.js';
import {collections,resolveObjectKey} from '../src/policy.js';
import {objectLink} from '../src/storage.js';
const owner:AuthUser={id:'owner-id',username:'owner',displayName:'Owner',isOwner:true,isAdmin:true,memberships:[]};
const member:AuthUser={...owner,id:'member-id',username:'member',isOwner:false,isAdmin:false,memberships:['tylion']};
async function serve(app:ReturnType<typeof createApp>){const server=app.listen(0,'127.0.0.1');await once(server,'listening');const address=server.address();assert.ok(address&&typeof address==='object');return {base:`http://127.0.0.1:${address.port}`,close:()=>new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()))};}

test('identity forwarding strips unrelated cookies and rejects duplicate sessions',()=>{
  assert.equal(centralCookie('unrelated=secret; auth_jeffersonwm_session=0123456789abcdef; tracking=abc'),'auth_jeffersonwm_session=0123456789abcdef');
  assert.equal(centralCookie('auth_jeffersonwm_session=0123456789abcdef; auth_jeffersonwm_session=other0123456789abc'),undefined);
  assert.equal(centralCookie('auth_jeffersonwm_session=bad token'),undefined);
});
test('blocked, deleted, unapproved and malformed identity records are denied',()=>{
  const user={...owner,isApproved:true,isBlocked:false,isDeleted:false};
  assert.ok(normalizeUser(user));
  for(const changed of [{isApproved:false},{isApproved:'true'},{isBlocked:true},{isDeleted:true},{id:''}])assert.equal(normalizeUser({...user,...changed}),null);
});
test('app membership alone and admin alone do not grant personal scans',()=>{
  assert.equal(canReadCollection(member,collections[1]),false);
  assert.equal(canReadCollection({...member,isAdmin:true},collections[1]),false);
  assert.equal(canReadCollection(owner,collections[1]),true);
  const previous=process.env.TYLION_SCANS_USER_IDS;
  try{process.env.TYLION_SCANS_USER_IDS=member.id;assert.equal(canReadCollection(member,collections[1]),true);assert.equal(canReadCollection({...member,memberships:[]},collections[1]),false);}finally{if(previous===undefined)delete process.env.TYLION_SCANS_USER_IDS;else process.env.TYLION_SCANS_USER_IDS=previous;}
});
test('private listing/link endpoints fail closed for anonymous, ungranted and unavailable identity',async()=>{
  let listCalls=0,linkCalls=0;
  for(const [status,expected] of [[{user:null,available:true},401],[{user:member,available:true},403],[{user:null,available:false},503],[{user:owner,available:false},503]] as const){
    const service=await serve(createApp({auth:async()=>status,list:async()=>{listCalls++;return {entries:[],nextCursor:null};},link:async()=>{linkCalls++;return {url:'https://example.invalid',expiresAt:null};}}));
    try{for(const route of ['/api/files?collection=scans','/api/file-link?collection=scans&key=secret.jpg','/api/files?collection=dooky','/api/file-link?collection=dooky&key=photos/test.jpg']){const response=await fetch(service.base+route);assert.equal(response.status,expected);assert.equal(response.headers.get('cache-control'),'no-store');assert.ok(!(await response.text()).includes('backblazeb2'));}}finally{await service.close();}
  }
  assert.equal(listCalls,0);assert.equal(linkCalls,0);
});
test('authorized owner is scoped to the configured collection and unknown keys are rejected',async()=>{
  const previous=process.env.TYLION_STORAGE;process.env.TYLION_STORAGE='b2';let calls=0;
  const service=await serve(createApp({auth:async()=>({user:owner,available:true}),list:async(c,prefix)=>{assert.equal(c.id,'scans');assert.equal(prefix,c.root);return {entries:[{key:c.root+'test.jpg',name:'test.jpg',folder:false,bytes:10,kind:'image',url:undefined}],nextCursor:null};},link:async(c,key)=>{calls++;assert.ok(key.startsWith(c.root));return {url:'https://example.invalid/temporary',expiresAt:new Date(Date.now()+120000).toISOString()};}}));
  try{
    const files=await fetch(service.base+'/api/files?collection=scans');assert.equal(files.status,200);assert.equal((await files.json()).entries[0].url,undefined);
    const allowed=await fetch(service.base+'/api/file-link?'+new URLSearchParams({collection:'scans',key:collections[1].root+'test.jpg'}));assert.equal(allowed.status,200);assert.equal(calls,1);
    for(const key of ['outside.jpg',collections[1].root+'../other.jpg']){const response=await fetch(service.base+'/api/file-link?'+new URLSearchParams({collection:'scans',key}));assert.equal(response.status,400);}
    assert.equal(calls,1);assert.throws(()=>resolveObjectKey(collections[1],collections[1].root));
  }finally{await service.close();if(previous===undefined)delete process.env.TYLION_STORAGE;else process.env.TYLION_STORAGE=previous;}
});

test('collection discovery hides private names and descriptions unless access is granted',async()=>{
  for(const status of [{user:null,available:true},{user:member,available:true},{user:owner,available:false},{user:owner,available:true}]){
    let calls=0;
    const service=await serve(createApp({auth:async()=>{calls++;return status;}}));
    try{
      const response=await fetch(service.base+'/api/collections');const text=await response.text();const data=JSON.parse(text);
      assert.equal(calls,1);assert.equal(response.headers.get('cache-control'),'no-store');
      assert.equal(data.session.user?.username,status.user?.username);
      assert.equal(data.collections.some((c:any)=>c.id==='scans'),status.available&&status.user===owner);
      assert.equal(data.collections.length,status.available&&status.user===owner?collections.length:0);
      if(!status.available||status.user!==owner){assert.ok(!text.includes(collections[1].name));assert.ok(!text.includes(collections[1].description));}
    }finally{await service.close();}
  }
});

test('sign out revokes the central session, forwards only its cookie, clears it, and requires same origin',async()=>{
  const oldBase=process.env.TYLION_AUTH_BASE_URL,oldOrigin=process.env.TYLION_ORIGIN;
  let logoutCalls=0,broken=false;
  const identity=createServer((req,res)=>{
    assert.equal(req.url,'/api/auth/logout');assert.equal(req.method,'POST');assert.equal(req.headers.cookie,'auth_jeffersonwm_session=0123456789abcdef');logoutCalls++;
    if(broken){res.writeHead(503).end();return;}
    res.setHeader('Content-Type','application/json');res.setHeader('Set-Cookie',['auth_jeffersonwm_session=; Path=/; Domain=.jeffersonwm.com; Max-Age=0; HttpOnly; Secure; SameSite=Lax','unrelated=ignored']);res.end('{"ok":true}');
  });
  identity.listen(0,'127.0.0.1');await once(identity,'listening');const address=identity.address();assert.ok(address&&typeof address==='object');
  process.env.TYLION_AUTH_BASE_URL=`http://127.0.0.1:${address.port}`;process.env.TYLION_ORIGIN='https://tylion.jeffersonwm.com';
  const service=await serve(createApp());
  const headers={Origin:process.env.TYLION_ORIGIN,Cookie:'tracking=ignore; auth_jeffersonwm_session=0123456789abcdef'};
  try{
    for(const origin of [undefined,'https://evil.invalid']){const denied=await fetch(service.base+'/api/auth/logout',{method:'POST',headers:origin?{Origin:origin}:{}});assert.equal(denied.status,403);}
    assert.equal((await fetch(service.base+'/api/auth/logout')).status,404);assert.equal(logoutCalls,0);
    const response=await fetch(service.base+'/api/auth/logout',{method:'POST',headers});assert.equal(response.status,200);assert.equal(logoutCalls,1);assert.deepEqual(await response.json(),{ok:true});assert.equal(response.headers.getSetCookie().length,1);assert.match(response.headers.get('set-cookie')!,/Max-Age=0/);
    broken=true;const failed=await fetch(service.base+'/api/auth/logout',{method:'POST',headers});assert.equal(failed.status,503);assert.equal(failed.headers.get('set-cookie'),null);
  }finally{
    await service.close();await new Promise<void>(resolve=>identity.close(()=>resolve()));
    if(oldBase===undefined)delete process.env.TYLION_AUTH_BASE_URL;else process.env.TYLION_AUTH_BASE_URL=oldBase;
    if(oldOrigin===undefined)delete process.env.TYLION_ORIGIN;else process.env.TYLION_ORIGIN=oldOrigin;
  }
});
test('real session verifier rechecks identity and denies a revoked session or outage',async()=>{
  const oldBase=process.env.TYLION_AUTH_BASE_URL;let current:any={...owner,isApproved:true,isBlocked:false,isDeleted:false};let cookie='';let broken=false;
  const identity=createServer((req,res)=>{cookie=req.headers.cookie||'';if(broken){res.writeHead(503).end();return;}res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:true,user:current}));});
  identity.listen(0,'127.0.0.1');await once(identity,'listening');const address=identity.address();assert.ok(address&&typeof address==='object');process.env.TYLION_AUTH_BASE_URL=`http://127.0.0.1:${address.port}`;
  const service=await serve(createApp());const headers={Cookie:'tracking=ignore; auth_jeffersonwm_session=0123456789abcdef'};
  try{
    let response=await fetch(service.base+'/api/collections',{headers});assert.equal((await response.json()).collections.find((c:any)=>c.id==='scans').locked,false);assert.equal(cookie,'auth_jeffersonwm_session=0123456789abcdef');
    current=null;response=await fetch(service.base+'/api/files?collection=scans',{headers});assert.equal(response.status,401);
    current={...owner,isApproved:true,isBlocked:true,isDeleted:false};response=await fetch(service.base+'/api/files?collection=scans',{headers});assert.equal(response.status,401);
    broken=true;response=await fetch(service.base+'/api/files?collection=scans',{headers});assert.equal(response.status,503);
  }finally{await service.close();await new Promise<void>(resolve=>identity.close(()=>resolve()));if(oldBase===undefined)delete process.env.TYLION_AUTH_BASE_URL;else process.env.TYLION_AUTH_BASE_URL=oldBase;}
});
test('foreign-origin requests are denied before storage and login cannot redirect to caller input',async()=>{
  const oldOrigin=process.env.TYLION_ORIGIN;process.env.TYLION_ORIGIN='https://tylion.jeffersonwm.com';let authCalls=0;
  const service=await serve(createApp({auth:async()=>{authCalls++;return {user:owner,available:true};}}));
  try{
    const denied=await fetch(service.base+'/api/file-link?collection=scans',{headers:{Origin:'https://evil.invalid'}});assert.equal(denied.status,403);assert.equal(authCalls,0);
    const crossSite=await fetch(service.base+'/api/files?collection=scans',{headers:{'Sec-Fetch-Site':'cross-site'}});assert.equal(crossSite.status,403);
    const login=await fetch(service.base+'/api/auth/login?returnTo=https://evil.invalid',{redirect:'manual',headers:{Host:'evil.invalid'}});assert.equal(login.status,303);const url=new URL(login.headers.get('location')!);assert.equal(url.origin,'https://auth.jeffersonwm.com');assert.equal(url.searchParams.get('returnTo'),'https://tylion.jeffersonwm.com/');
  }finally{await service.close();if(oldOrigin===undefined)delete process.env.TYLION_ORIGIN;else process.env.TYLION_ORIGIN=oldOrigin;}
});
test('one server serves built frontend and API, never source/config or unknown API routes',async()=>{
  const directory=mkdtempSync(path.join(tmpdir(),'tylion-static-'));mkdirSync(path.join(directory,'assets'));writeFileSync(path.join(directory,'index.html'),'<!doctype html><title>Tylion production test</title>');writeFileSync(path.join(directory,'assets','test.js'),'console.log("test")');
  const service=await serve(createApp({frontendDirectory:directory}));
  try{const root=await fetch(service.base+'/');assert.equal(root.status,200);assert.match(await root.text(),/Tylion production test/);assert.match(root.headers.get('content-security-policy')||'',/frame-ancestors 'none'/);assert.equal((await fetch(service.base+'/api/health')).status,200);for(const target of ['/api/unknown','/.env','/backend/src/auth.ts','/missing.js'])assert.equal((await fetch(service.base+target)).status,404);const asset=await fetch(service.base+'/assets/test.js');assert.match(asset.headers.get('cache-control')||'',/immutable/);}finally{await service.close();rmSync(directory,{recursive:true,force:true});}
});
test('private signed links expire in 120 seconds and force active content to attachment',async()=>{
  const oldId=process.env.B2_SCANS_KEY_ID,oldSecret=process.env.B2_SCANS_APPLICATION_KEY;
  process.env.B2_SCANS_KEY_ID='unit-test-key';process.env.B2_SCANS_APPLICATION_KEY='unit-test-secret-not-real';
  try{const result=await objectLink(collections[1],collections[1].root+'page.svg',true);const url=new URL(result.url);assert.equal(url.hostname,'s3.us-west-004.backblazeb2.com');assert.equal(url.searchParams.get('X-Amz-Expires'),'120');assert.match(url.searchParams.get('response-content-disposition')||'',/^attachment/);assert.equal(url.searchParams.get('response-content-type'),'application/octet-stream');assert.match(url.searchParams.get('response-cache-control')||'',/no-store/);}finally{if(oldId===undefined)delete process.env.B2_SCANS_KEY_ID;else process.env.B2_SCANS_KEY_ID=oldId;if(oldSecret===undefined)delete process.env.B2_SCANS_APPLICATION_KEY;else process.env.B2_SCANS_APPLICATION_KEY=oldSecret;}
});
