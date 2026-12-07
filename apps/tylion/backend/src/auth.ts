import type { Request } from 'express';
import type { Collection } from './policy.js';
export type AuthUser = { id:string; username:string; displayName:string; isOwner:boolean; isAdmin:boolean; memberships:string[] };
export type AuthStatus = { user:AuthUser|null; available:boolean };
const cookieName='auth_jeffersonwm_session';
export function centralCookie(header=''):string|undefined {
  const matches=header.split(';').map(v=>v.trim()).filter(v=>v.startsWith(cookieName+'='));
  if(matches.length!==1)return undefined;
  const value=matches[0].slice(cookieName.length+1);
  if(!/^[A-Za-z0-9._~-]{16,1024}$/.test(value))return undefined;
  return `${cookieName}=${value}`;
}
export function normalizeUser(value:unknown):AuthUser|null {
  if(!value||typeof value!=='object')return null;
  const u=value as Record<string,unknown>;
  if(typeof u.id!=='string'||!u.id||typeof u.username!=='string'||u.isApproved!==true||u.isBlocked!==false||u.isDeleted!==false)return null;
  return {id:u.id,username:u.username,displayName:typeof u.displayName==='string'?u.displayName:u.username,isOwner:u.isOwner===true,isAdmin:u.isAdmin===true,memberships:Array.isArray(u.memberships)?u.memberships.filter((v):v is string=>typeof v==='string'):[]};
}
export function hasAppAccess(user:AuthUser|null):boolean {
  return !!user&&(user.isOwner||user.isAdmin||user.memberships.includes('tylion'));
}
export function canReadCollection(user:AuthUser|null,c:Collection):boolean {
  if(c.visibility==='public')return true;
  if(!user||!hasAppAccess(user))return false;
  const grants=(process.env.TYLION_SCANS_USER_IDS||'').split(',').map(v=>v.trim()).filter(Boolean);
  return user.isOwner||(c.id==='scans'&&grants.includes(user.id));
}
export function authBaseURL():URL {
  const url=new URL(process.env.TYLION_AUTH_BASE_URL||'https://auth.jeffersonwm.com');
  const loopback=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  if(url.username||url.password||url.search||url.hash||(url.protocol!=='https:'&&!(process.env.NODE_ENV!=='production'&&url.protocol==='http:'&&loopback)))throw new Error('Invalid identity URL');
  return url;
}
export async function getAuthStatus(req:Request):Promise<AuthStatus> {
  const cookie=centralCookie(req.headers.cookie);
  if(!cookie)return {user:null,available:true};
  try {
    const response=await fetch(new URL('/api/auth/status',authBaseURL()),{headers:{Cookie:cookie,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(5000)});
    if(!response.ok)return {user:null,available:false};
    const data=await response.json() as {ok?:boolean;user?:unknown};
    if(data.ok!==true)return {user:null,available:false};
    return {user:normalizeUser(data.user),available:true};
  }catch{return {user:null,available:false};}
}
export async function logoutSession(req:Request):Promise<string[]> {
  const cookie=centralCookie(req.headers.cookie);
  const response=await fetch(new URL('/api/auth/logout',authBaseURL()),{
    method:'POST',headers:{...(cookie?{Cookie:cookie}:{}),Accept:'application/json'},
    redirect:'error',signal:AbortSignal.timeout(5000)
  });
  if(!response.ok||(await response.json() as {ok?:boolean}).ok!==true)throw new Error('Sign out failed');
  return response.headers.getSetCookie().filter(value=>value.startsWith(cookieName+'='));
}
export function loginURL():string {
  const origin=new URL(process.env.TYLION_ORIGIN||'http://127.0.0.1:5180');
  if(!['http:','https:'].includes(origin.protocol)||origin.username||origin.password)throw new Error('Invalid Tylion origin');
  const url=new URL('/home',authBaseURL());
  url.searchParams.set('returnTo',origin.origin+'/');return url.toString();
}
