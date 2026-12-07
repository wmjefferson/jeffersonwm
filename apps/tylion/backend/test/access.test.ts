import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { collections,resolvePrefix,publicURL,kindOf } from '../src/policy.js';
test('private file names and links are denied before touching storage',async()=>{
  const server=createApp().listen(0,'127.0.0.1');await once(server,'listening');
  try{const address=server.address();assert.ok(address&&typeof address==='object');const response=await fetch(`http://127.0.0.1:${address.port}/api/files?collection=scans`);assert.equal(response.status,401);const body=await response.text();assert.ok(!body.includes('backblazeb2.com'));assert.ok(!body.includes('Scans and Photos'));}finally{await new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
});
test('collection scope rejects sibling prefixes and traversal',()=>{
  const c=collections[0];for(const prefix of ['other/','photos/../secret/','photos/./','photos\\01/'])assert.throws(()=>resolvePrefix(c,prefix));assert.equal(resolvePrefix(c,'photos/01'),'photos/01/');
});
test('configured B2 collections never expose public links; explicit public fixtures encode object names',()=>{
  for(const collection of collections){assert.equal(collection.visibility,'private');assert.equal(publicURL(collection,collection.root+'secret.jpg'),undefined);}
  const fixture={...collections[0],visibility:'public' as const,publicBase:'https://example.com/files/'};
  assert.equal(publicURL(fixture,'photos/01/a #1.jpg'),'https://example.com/files/photos/01/a%20%231.jpg');
});
test('active content is not offered as an image preview',()=>{assert.equal(kindOf('image.svg'),'file');assert.equal(kindOf('page.html'),'file');assert.equal(kindOf('photo.JPG'),'image');});
