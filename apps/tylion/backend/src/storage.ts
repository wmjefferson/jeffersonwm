import { readFileSync } from 'node:fs';
import { S3Client, ListObjectsV2Command, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { kindOf,publicURL,type Collection } from './policy.js';
const clients=new Map<string,S3Client>();
export function client(collection:Collection) {
  if(clients.has(collection.id))return clients.get(collection.id)!;
  const prefix=collection.id==='scans'?'B2_SCANS':'B2_DOOKY';
  let accessKeyId=process.env[`${prefix}_KEY_ID`];
  let secretAccessKey=process.env[`${prefix}_APPLICATION_KEY`];
  if(process.env.TYLION_CREDENTIALS_FILE){
    const all=JSON.parse(readFileSync(process.env.TYLION_CREDENTIALS_FILE,'utf8'));
    accessKeyId=all[collection.id]?.accessKeyId;secretAccessKey=all[collection.id]?.secretAccessKey;
  }else if(process.env.TYLION_RCLONE_CONFIG){
    if(process.env.NODE_ENV==='production')throw new Error('Use dedicated environment credentials in production');
    const text=readFileSync(process.env.TYLION_RCLONE_CONFIG,'utf8');
    const section=text.split(/^\[/m).find(s=>s.startsWith(collection.remote+']'));
    accessKeyId=section?.match(/^account\s*=\s*(.+)$/m)?.[1].trim();
    secretAccessKey=section?.match(/^key\s*=\s*(.+)$/m)?.[1].trim();
  }
  if(!accessKeyId||!secretAccessKey)throw new Error('Storage credentials missing');
  const endpoint=process.env.B2_ENDPOINT||'https://s3.us-west-004.backblazeb2.com';
  if(new URL(endpoint).protocol!=='https:')throw new Error('HTTPS required');
  const value=new S3Client({ endpoint,region:process.env.B2_REGION||'us-west-004',forcePathStyle:true,credentials:{accessKeyId,secretAccessKey},maxAttempts:2 });
  clients.set(collection.id,value);return value;
}
export async function listFiles(collection:Collection,prefix:string,cursor?:string) {
  const response=await client(collection).send(new ListObjectsV2Command({Bucket:collection.bucket,Prefix:prefix,Delimiter:'/',MaxKeys:100,ContinuationToken:cursor}));
  const folders=(response.CommonPrefixes||[]).flatMap(item=>item.Prefix?[{key:item.Prefix,name:item.Prefix.slice(prefix.length).replace(/\/$/,''),folder:true,bytes:0,kind:'folder'}]:[]);
  const files=(response.Contents||[]).flatMap(item=>item.Key&&item.Key!==prefix?[{key:item.Key,name:item.Key.slice(prefix.length),folder:false,bytes:item.Size||0,kind:kindOf(item.Key),url:publicURL(collection,item.Key)}]:[]);
  return {entries:[...folders,...files],nextCursor:response.NextContinuationToken||null};
}
export async function objectLink(collection:Collection,key:string,preview:boolean){
  if(collection.visibility==='public')return {url:publicURL(collection,key)!,expiresAt:null};
  const inline=preview&&kindOf(key)==='image';
  const mime:Record<string,string>={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',avif:'image/avif'};
  const filename=key.split('/').pop()!;
  const encoded=encodeURIComponent(filename).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
  const command=new GetObjectCommand({Bucket:collection.bucket,Key:key,ResponseCacheControl:'private, no-store, max-age=0',ResponseContentType:inline?mime[key.split('.').pop()!.toLowerCase()]:'application/octet-stream',ResponseContentDisposition:`${inline?'inline':'attachment'}; filename*=UTF-8''${encoded}`});
  const url=await getSignedUrl(client(collection),command,{expiresIn:120});
  return {url,expiresAt:new Date(Date.now()+120000).toISOString()};
}
