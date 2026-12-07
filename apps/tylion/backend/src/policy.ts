import path from 'node:path';
export type Collection = { id:string; name:string; visibility:'public'|'private'; description:string; bucket:string; root:string; remote:string; publicBase?:string };
export const collections: Collection[] = [
  { id:'dooky',name:'Dooky Detective',visibility:'private',description:'Your private photo collection. Six folders, one place to explore.',bucket:'dooky-detective',root:'photos/',remote:'dooky' },
  { id:'scans',name:'Scans & artwork',visibility:'private',description:'Original scans and artwork, kept private.',bucket:'scans-art',root:'Scans and Photos of Art and Shit/',remote:'scansart' },
];
export function resolvePrefix(collection:Collection, input:unknown):string {
  const value=typeof input==='string'&&input?input:collection.root;
  if(value.includes('\\')||value.includes('\0')||value.split('/').some(p=>p==='..'||p==='.')||!value.startsWith(collection.root)) throw new Error('Invalid folder');
  if(value.length>2048) throw new Error('Invalid folder');
  return value.endsWith('/')?value:value+'/';
}
export function kindOf(key:string):string {
  const extension=path.extname(key).toLowerCase();
  if(['.jpg','.jpeg','.png','.webp','.gif','.avif'].includes(extension))return 'image';
  if(['.mp3','.wav','.ogg','.flac','.m4a'].includes(extension))return 'audio';
  if(['.mp4','.webm','.mov','.mkv'].includes(extension))return 'video';
  if(['.pdf','.doc','.docx','.txt','.md','.csv','.xlsx','.pptx'].includes(extension))return 'document';
  if(['.zip','.7z','.rar','.tar','.gz'].includes(extension))return 'archive';
  return 'file';
}
export function resolveObjectKey(collection:Collection,input:unknown):string {
  if(typeof input!=='string'||!input||input.length>2048||input.includes('\\')||input.includes('\0')||input.split('/').some(p=>p==='.'||p==='..')||!input.startsWith(collection.root)||input===collection.root||input.endsWith('/'))throw new Error('Invalid object');
  return input;
}
export function publicURL(collection:Collection,key:string):string|undefined {
  if(collection.visibility!=='public'||!collection.publicBase||!key.startsWith(collection.root))return undefined;
  const url=new URL(collection.publicBase);
  if(url.protocol!=='https:')throw new Error('HTTPS required');
  return collection.publicBase+key.split('/').map(encodeURIComponent).join('/');
}
