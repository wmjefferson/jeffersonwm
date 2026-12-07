import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
declare const __TYLION_VERSION__: string;
type Collection = { id: string; name: string; visibility: 'public'|'private'; description: string; locked: boolean };
type Entry = { key: string; name: string; folder: boolean; bytes: number; kind: string; url?: string };
type Session = { user:{username:string;displayName:string}|null;hasAppAccess:boolean;available:boolean;localDevelopment:boolean };
const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
async function request<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(apiBase + url, { signal, credentials: 'include', cache:'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}
function size(bytes: number) { return bytes >= 1e6 ? `${(bytes/1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes/1000))} KB`; }
function App() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [collection, setCollection] = useState('dooky');
  const [prefix, setPrefix] = useState('photos/');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [filter, setFilter] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [cursor, setCursor] = useState<string | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [selected, setSelected] = useState<Entry | null>(null);
  const [session,setSession]=useState<Session|null>(null);
  const [accessRevision,setAccessRevision]=useState(0);
  const [accessReady,setAccessReady]=useState(false);
  const [signingOut,setSigningOut]=useState(false);
  const accessRequest=useRef(0);
  const accessSnapshot=useRef('');
  const contentRevision=useRef(0);
  const signOutPending=useRef(false);
  const collectionRef=useRef(collection);collectionRef.current=collection;
  async function refreshAccess(){
    if(signOutPending.current)return;
    const revision=++accessRequest.current;
    try{
      const data=await request<{session:Session;collections:Collection[]}>('/api/collections');
      if(revision!==accessRequest.current)return;
      const snapshot=JSON.stringify(data);
      if(snapshot===accessSnapshot.current){setAccessReady(true);return;}
      accessSnapshot.current=snapshot;contentRevision.current++;
      setSession(data.session);setCollections(data.collections);setSelected(null);setEntries([]);
      if(!data.collections.some(c=>c.id===collectionRef.current)){setCollection('dooky');setPrefix('photos/');setCursor(null);setFilter('');}
      setAccessReady(true);setAccessRevision(value=>value+1);
    }catch{
      if(revision!==accessRequest.current)return;
      accessSnapshot.current='';contentRevision.current++;
      setSession(null);setCollections(previous=>previous.filter(c=>c.visibility==='public'));setCollection('dooky');setPrefix('photos/');setCursor(null);setSelected(null);setEntries([]);setAccessReady(true);setAccessRevision(value=>value+1);
    }
  }
  useEffect(()=>{
    void refreshAccess();
    const refresh=()=>{if(document.visibilityState==='visible')void refreshAccess();};
    window.addEventListener('focus',refresh);window.addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',refresh);
    const timer=window.setInterval(refresh,60000);
    return()=>{accessRequest.current++;window.clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('pageshow',refresh);document.removeEventListener('visibilitychange',refresh);};
  },[]);
  async function signOut(){
    signOutPending.current=true;accessSnapshot.current='';contentRevision.current++;
    accessRequest.current++;setSigningOut(true);setAccessReady(false);setSelected(null);setEntries([]);setCollections(previous=>previous.filter(c=>c.visibility==='public'));setCollection('dooky');setPrefix('photos/');setCursor(null);setFilter('');
    try{
      const response=await fetch(apiBase+'/api/auth/logout',{method:'POST',credentials:'include',cache:'no-store'});
      if(!response.ok)throw new Error('Unable to sign out. Please try again.');
      setSession(null);signOutPending.current=false;await refreshAccess();
    }catch(error){signOutPending.current=false;await refreshAccess();setNotice((error as Error).message);}
    finally{setSigningOut(false);}
  }
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setNotice(''); setEntries([]); setSelected(null); setNext(null);
    if(!accessReady||!collections.some(c=>c.id===collection&&!c.locked))return()=>controller.abort();
    const revision=contentRevision.current;
    const params = new URLSearchParams({ collection, prefix }); if(cursor) params.set('cursor', cursor);
    request<{entries:Entry[];nextCursor:string|null;notice?:string}>(`/api/files?${params}`,controller.signal)
      .then(data=>{if(controller.signal.aborted||revision!==contentRevision.current)return;setEntries(data.entries);setNext(data.nextCursor);setNotice(data.notice||'');})
      .catch(error=>{if(error.name!=='AbortError')setNotice(error.message);})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return ()=>controller.abort();
  }, [collection,prefix,cursor,accessRevision,accessReady]);
  useEffect(()=>{const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setSelected(null);};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[]);
  const current = collections.find(c=>c.id===collection);
  const visible=entries.filter(e=>e.name.toLowerCase().includes(filter.toLowerCase()));
  function choose(c:Collection) {setCollection(c.id);setPrefix(c.id==='dooky'?'photos/':'');setCursor(null);setFilter('');}
  async function open(entry:Entry) {
    if(entry.folder){setPrefix(entry.key);setCursor(null);setFilter('');return;}
    if(current?.visibility==='public'){setSelected(entry);return;}
    const revision=contentRevision.current;
    try{const access=await request<{url:string}>(`/api/file-link?${new URLSearchParams({collection,key:entry.key,preview:entry.kind==='image'?'1':'0'})}`);if(revision===contentRevision.current)setSelected({...entry,url:access.url});}
    catch(error){setNotice((error as Error).message);void refreshAccess();}
  }
  async function download(entry:Entry){
    const revision=contentRevision.current;
    try{const access=await request<{url:string}>(`/api/file-link?${new URLSearchParams({collection,key:entry.key})}`);if(revision===contentRevision.current)window.location.assign(access.url);}
    catch(error){setNotice((error as Error).message);setSelected(null);void refreshAccess();}
  }
  function up(){const parts=prefix.replace(/\/$/,'').split('/');parts.pop();setPrefix(parts.length?parts.join('/')+'/':'');setCursor(null);}
  return <div className="shell">
    <aside><a className="brand" href={import.meta.env.BASE_URL}><span className="brand-icon">t</span>Tylion</a><p className="eyebrow">YOUR FILE LIBRARY</p>
      <nav aria-label="Collections">{collections.map(c=><button key={c.id} className={collection===c.id?'nav-item active':'nav-item'} onClick={()=>choose(c)}><span>{c.visibility==='private'?'◇':'▤'}</span>{c.name}{c.locked&&<small>Locked</small>}</button>)}</nav>
      <div className="aside-bottom"><span className="version">v{__TYLION_VERSION__} · Read-only</span><p>One library.<br/>Every kind of file.</p></div>
    </aside>
    <main><header><span className="eyebrow">WORKSPACE / LIBRARY</span><div className="account-controls">{session?.user&&<span className="account-name">{session.user.displayName}</span>}{signingOut?<span role="status">Signing out…</span>:!accessReady?<span role="status">Checking access…</span>:session?.user?<button className="account-link" onClick={()=>void signOut()}>Sign out</button>:<a className="account-link" href={apiBase+'/api/auth/login'}>Sign in</a>}</div></header>
      {!current?<section className="empty" role="status"><h1>{accessReady?'Your private library':'Checking access…'}</h1>{accessReady&&<><p>{session?.user?'No collections are available to this account.':'Sign in to browse your files.'}</p>{!session?.user&&<a className="primary" href={apiBase+'/api/auth/login'}>Sign in with JeffersonWM</a>}</>}</section>:<>
      <section className="intro"><div><h1>{current.name}</h1><p>{current.description}</p></div><span className={'badge '+(current.visibility==='private'?'private':'')}>{current.visibility==='private'?'Private collection':'Public collection'}</span></section>
      <section className="toolbar"><div className="breadcrumb"><button onClick={()=>{setPrefix(collection==='dooky'?'photos/':'');setCursor(null);}}>Library</button><span>/</span><span>{prefix||'Root'}</span>{prefix&&prefix!=='photos/'&&<button onClick={up}>Up one folder</button>}</div><label className="search"><span>⌕</span><input aria-label="Filter current page" placeholder="Filter this page…" value={filter} onChange={e=>setFilter(e.target.value)}/></label></section>
      {notice&&<div className="notice" role="status">{notice}</div>}
      {current?.locked?<section className="empty"><span className="empty-icon">◇</span><h2>Your private space</h2><p>{session?.user?'This collection is owner-only unless access has been explicitly granted to your account.':'Sign in through JeffersonWM Auth to open collections your account is allowed to read.'}</p>{!session?.available&&<p>Private access stays closed while the identity service is unavailable.</p>}{session?.localDevelopment&&<p className="fine">Production sign-in cookies are shared across jeffersonwm.com subdomains. They cannot be used on this loopback address. Use the deployed Tylion hostname for real sign-in.</p>}<a className="primary" href={apiBase+'/api/auth/login'}>{session?.user?'Manage account':'Sign in with JeffersonWM'}</a></section>:<>
      <div className="table-head"><span>NAME</span><span>TYPE</span><span>SIZE</span></div>
      {loading?<div className="empty" role="status">Loading your collection…</div>:visible.length?<div className="file-list">{visible.map(entry=><button className="file-row" key={entry.key} onClick={()=>open(entry)}><span className={'file-symbol '+(entry.folder?'folder':'')}>{entry.folder?'▱':entry.kind==='image'?'▧':'▤'}</span><span className="file-name">{entry.name}</span><span className="file-type">{entry.folder?'Folder':entry.kind}</span><span className="file-size">{entry.folder?'—':size(entry.bytes)}</span></button>)}</div>:<section className="empty"><h2>{filter?'No matching files':'Ready for your files'}</h2><p>{filter?'Try another filename. Filtering applies to this page only.':'The storage connection is disabled until you enable it locally.'}</p></section>}
      {next&&<button className="primary" onClick={()=>setCursor(next)}>Next page</button>}{cursor&&<button className="secondary" onClick={()=>setCursor(null)}>First page</button>}
      </>}
      </>}
      <footer><span>Images · Documents · Audio · Video · Archives</span><span>Backblaze B2 storage</span></footer>
    </main>
    {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="file-title" onClick={e=>e.stopPropagation()}><button className="close" autoFocus aria-label="Close preview" onClick={()=>setSelected(null)}>×</button><p className="eyebrow">FILE DETAILS</p><h2 id="file-title">{selected.name}</h2>{selected.kind==='image'&&selected.url?<img className="preview" referrerPolicy="no-referrer" src={selected.url} alt={selected.name}/>:<div className="file-placeholder">Preview for this format is planned.</div>}<p>{selected.kind} · {size(selected.bytes)}</p>{current?.visibility==='private'?<button className="primary" onClick={()=>void download(selected)}>Download file</button>:selected.url&&<a className="primary" href={selected.url} target="_blank" rel="noopener noreferrer">Open original</a>}<p className="fine">{current?.visibility==='private'?'Private collection. Temporary file links expire after two minutes.':'This collection is public. Anyone with a file URL can access it.'}</p></section></div>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
