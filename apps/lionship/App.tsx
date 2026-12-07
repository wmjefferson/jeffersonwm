
import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';

interface LinkItem {
  id: string;
  title: string;
  url: string;
  acronym: string;
  category: string;
  tags?: string;
  scope?: 'global' | 'personal';
  owner_user_id?: string | null;
}

interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  image_url?: string | null;
  description?: string | null;
  category?: string | null;
  tags?: string | null;
  scope?: 'global' | 'personal';
  owner_user_id?: string | null;
}

interface AuthUser {
  id: string;
  username: string;
  displayName?: string | null;
  isAdmin: boolean;
  isOwner: boolean;
  isApproved: boolean;
  isBlocked: boolean;
  isDeleted: boolean;
  memberships?: string[];
}

interface AuthStatusResponse {
  ok: boolean;
  user: AuthUser | null;
  requireAuth: boolean;
  hasUsers: boolean;
  apps: Array<{ key: string; label: string; description?: string | null }>;
}

const INITIAL_LINKS: LinkItem[] = [];
const SAMPLE_BOOKMARKS: BookmarkItem[] = [
  { id: 'bookmark-jeffersonwm', title: 'JeffersonWM', url: 'https://jeffersonwm.com/', description: 'The central project hub for the JeffersonWM app family.', category: 'JeffersonWM', tags: 'PROJECTS,HOME', scope: 'global' },
  { id: 'bookmark-lionship', title: 'Lionship', url: 'https://jeffersonwm.com/lionship/', description: 'The shared links and bookmarks workspace.', category: 'JeffersonWM', tags: 'TOOLS,LINKS', scope: 'global' },
  { id: 'bookmark-perihelion', title: 'Perihelion', url: 'https://jeffersonwm.com/perihelion/', description: 'A private image archive and organization workspace.', category: 'Archive', tags: 'IMAGES,ARCHIVE', scope: 'global' },
  { id: 'bookmark-stallioneer', title: 'Stallioneer', url: 'https://jeffersonwm.com/stallioneer/', description: 'A personal library inventory and scanning workspace.', category: 'Library', tags: 'BOOKS,INVENTORY', scope: 'global' },
  { id: 'bookmark-figma', title: 'Figma', url: 'https://www.figma.com/', image_url: 'bookmarks/figma.svg', description: 'Collaborative interface design and prototyping.', category: 'Design', tags: 'DESIGN,UI,COLLABORATION', scope: 'global' },
  { id: 'bookmark-aws', title: 'Amazon Web Services', url: 'https://aws.amazon.com/', image_url: 'bookmarks/aws.ico', description: 'Cloud infrastructure and platform services.', category: 'Cloud', tags: 'CLOUD,INFRASTRUCTURE,DEVOPS', scope: 'global' },
  { id: 'bookmark-ibm-cloud', title: 'IBM Cloud', url: 'https://www.ibm.com/cloud', image_url: 'bookmarks/ibm-cloud.ico', description: 'Cloud services for enterprise applications and AI workloads.', category: 'Cloud', tags: 'CLOUD,INFRASTRUCTURE,DEVOPS', scope: 'global' },
  { id: 'bookmark-w3schools', title: 'W3Schools', url: 'https://www.w3schools.com/', image_url: 'bookmarks/w3schools.svg', description: 'Web development tutorials and reference material.', category: 'Learning', tags: 'LEARNING,WEB,REFERENCE', scope: 'global' },
  { id: 'bookmark-tensorflow', title: 'TensorFlow', url: 'https://www.tensorflow.org/', image_url: 'bookmarks/tensorflow.svg', description: 'Open-source machine-learning platform.', category: 'AI', tags: 'AI,MACHINE-LEARNING,DEVELOPMENT', scope: 'global' },
  { id: 'bookmark-git', title: 'Git', url: 'https://git-scm.com/', image_url: 'bookmarks/git.svg', description: 'Distributed version control for source code.', category: 'Development', tags: 'DEVELOPMENT,VERSION-CONTROL,TOOLS', scope: 'global' },
  { id: 'bookmark-nodejs', title: 'Node.js', url: 'https://nodejs.org/', image_url: 'bookmarks/nodejs.svg', description: 'JavaScript runtime for servers and tools.', category: 'Development', tags: 'JAVASCRIPT,BACKEND,DEVELOPMENT', scope: 'global' },
  { id: 'bookmark-react', title: 'React', url: 'https://react.dev/', image_url: 'bookmarks/react.svg', description: 'JavaScript library for user interfaces.', category: 'Development', tags: 'JAVASCRIPT,FRONTEND,UI', scope: 'global' },
  { id: 'bookmark-webpack', title: 'webpack', url: 'https://webpack.js.org/', image_url: 'bookmarks/webpack.svg', description: 'Module bundler for web applications.', category: 'Development', tags: 'JAVASCRIPT,FRONTEND,BUILD', scope: 'global' },
  { id: 'bookmark-npm', title: 'npm', url: 'https://www.npmjs.com/', image_url: 'bookmarks/npm.svg', description: 'Package registry and tooling for JavaScript.', category: 'Development', tags: 'JAVASCRIPT,PACKAGES,TOOLS', scope: 'global' },
];

type SortKey = 'acronym' | 'title';
type SortOrder = 'asc' | 'desc';
type SearchEngine = 'GOOGLE' | 'BING';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const AUTH_BASE_URL = (import.meta.env.VITE_AUTH_BASE_URL || 'https://auth.jeffersonwm.com').replace(/\/$/, '');
const apiUrl = (path: string) => `${API_BASE_URL}${path}`;
const authUrl = (path: string) => `${AUTH_BASE_URL}${path}`;
const bookmarkImageUrl = (imageUrl?: string | null) => {
  if (!imageUrl) return null;
  if (/^(https?:)?\/\//i.test(imageUrl) || imageUrl.startsWith('data:')) return imageUrl;
  const basePath = import.meta.env.BASE_URL || '/lionship/';
  return `${basePath.replace(/\/?$/, '/')}${imageUrl.replace(/^\//, '')}`;
};

const BookmarkHome: React.FC<{
  bookmarks: BookmarkItem[];
  view: 'LIST' | 'GALLERY';
  setView: (view: 'LIST' | 'GALLERY') => void;
  canEdit: boolean;
  canEditBookmark: (bookmark: BookmarkItem) => boolean;
  canCreateGlobal: boolean;
  editing: BookmarkItem | null;
  draft: Omit<BookmarkItem, 'id'>;
  onDraftChange: (draft: Omit<BookmarkItem, 'id'>) => void;
  onAdd: () => void;
  onEdit: (bookmark: BookmarkItem) => void;
  onDelete: (bookmark: BookmarkItem) => void;
  onCancel: () => void;
  onSave: () => void;
}> = ({ bookmarks, view, setView, canEdit, canEditBookmark, canCreateGlobal, editing, draft, onDraftChange, onAdd, onEdit, onDelete, onCancel, onSave }) => (
  <main className="shell-frame mt-[26px] max-w-5xl pb-20">
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#e5e5e5] pb-4">
      <div>
        <p className="mb-1 text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-500">Lionship</p>
        <h1 className="m-0 text-3xl font-bold tracking-tight">Bookmarks</h1>
        <p className="mt-2 max-w-xl text-sm text-zinc-500">A separate collection of saved sites. Open a bookmark to visit it, or edit its information when you have access.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-[10px] font-bold font-heading uppercase tracking-widest">
        <button type="button" onClick={() => setView('LIST')} className={view === 'LIST' ? 'text-black underline decoration-2' : 'text-zinc-400 hover:text-black'}>List</button>
        <button type="button" onClick={() => setView('GALLERY')} className={view === 'GALLERY' ? 'text-black underline decoration-2' : 'text-zinc-400 hover:text-black'}>Gallery</button>
        {canEdit ? <button type="button" onClick={onAdd} className="border border-[#202522] bg-[#202522] px-3 py-2 text-[#fafafa] hover:bg-[#3f4a41]">Add bookmark</button> : null}
      </div>
    </div>

    {editing ? (
      <section className="mb-8 border border-[#d4d4d8] bg-white p-4 shadow-[0_18px_40px_rgba(15,23,42,0.08)]">
        <h2 className="mb-4 text-[12px] font-bold font-heading uppercase tracking-widest text-[#59615a]">{editing.id ? 'Edit bookmark' : 'Add bookmark'}</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-500">Name<input value={draft.title} onChange={event => onDraftChange({ ...draft, title: event.target.value })} className="mt-1 block w-full border border-[#d4d4d8] px-2 py-1.5 text-sm font-normal normal-case tracking-normal" /></label>
          <label className="text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-500">URL<input value={draft.url} onChange={event => onDraftChange({ ...draft, url: event.target.value })} className="mt-1 block w-full border border-[#d4d4d8] px-2 py-1.5 text-sm font-normal normal-case tracking-normal" /></label>
          <label className="text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-500">Category<input value={draft.category || ''} onChange={event => onDraftChange({ ...draft, category: event.target.value })} className="mt-1 block w-full border border-[#d4d4d8] px-2 py-1.5 text-sm font-normal normal-case tracking-normal" /></label>
          <label className="text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-500">Tags<input value={draft.tags || ''} onChange={event => onDraftChange({ ...draft, tags: event.target.value })} className="mt-1 block w-full border border-[#d4d4d8] px-2 py-1.5 text-sm font-normal normal-case tracking-normal" placeholder="Comma-separated" /></label>
          <label className="text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-500 md:col-span-2">Card image URL<input value={draft.image_url || ''} onChange={event => onDraftChange({ ...draft, image_url: event.target.value })} className="mt-1 block w-full border border-[#d4d4d8] px-2 py-1.5 text-sm font-normal normal-case tracking-normal" placeholder="bookmarks/example.svg or https://..." /></label>
        </div>
        <label className="mt-4 block text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-500">Description<textarea value={draft.description || ''} onChange={event => onDraftChange({ ...draft, description: event.target.value })} className="mt-1 block min-h-20 w-full border border-[#d4d4d8] px-2 py-1.5 text-sm font-normal normal-case tracking-normal" /></label>
        {canCreateGlobal ? <label className="mt-4 block text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-500">Scope<select value={draft.scope || 'global'} onChange={event => onDraftChange({ ...draft, scope: event.target.value as 'global' | 'personal' })} className="ml-2 border border-[#d4d4d8] bg-white px-2 py-1 text-sm font-normal normal-case tracking-normal"><option value="global">Global</option><option value="personal">Personal</option></select></label> : null}
        <div className="mt-4 flex gap-2"><button type="button" onClick={onSave} className="border border-[#202522] bg-[#202522] px-4 py-2 text-[10px] font-bold font-heading uppercase tracking-widest text-white">Save</button><button type="button" onClick={onCancel} className="border border-[#d4d4d8] px-4 py-2 text-[10px] font-bold font-heading uppercase tracking-widest">Cancel</button></div>
      </section>
    ) : null}

    <section className={view === 'GALLERY' ? 'grid grid-cols-1 gap-4 md:grid-cols-2' : 'flex flex-col gap-3'} aria-label="Bookmarks">
      {bookmarks.map(bookmark => (
        <article key={bookmark.id} className={view === 'GALLERY' ? 'border border-[#d4d4d8] bg-white p-5 shadow-[0_18px_40px_rgba(15,23,42,0.06)]' : 'flex flex-wrap items-center justify-between gap-4 border border-[#d4d4d8] bg-white p-4'}>
          <div className={view === 'LIST' ? 'flex min-w-0 items-start gap-4' : 'min-w-0'}>
            {bookmark.image_url ? <div className={view === 'GALLERY' ? 'mb-4 flex h-28 items-center justify-center border border-[#e5e5e5] bg-[#fafafa] p-5' : 'flex h-12 w-12 shrink-0 items-center justify-center border border-[#e5e5e5] bg-[#fafafa] p-2'}><img src={bookmarkImageUrl(bookmark.image_url) || undefined} alt="" className="max-h-full max-w-full object-contain" /></div> : null}
            <div className="min-w-0"><div className="flex flex-wrap items-baseline gap-2"><h2 className="m-0 text-lg font-bold"><a href={bookmark.url} target="_blank" rel="noreferrer" className="hover:underline">{bookmark.title}</a></h2>{bookmark.category ? <span className="text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-400">{bookmark.category}</span> : null}</div>{bookmark.description ? <p className="mb-0 mt-2 text-sm text-zinc-500">{bookmark.description}</p> : null}{bookmark.tags ? <p className="mb-0 mt-3 text-[10px] font-bold font-heading uppercase tracking-widest text-blue-700">{bookmark.tags}</p> : null}</div>
          </div>
          <div className="flex shrink-0 gap-3 text-[10px] font-bold font-heading uppercase tracking-widest"><a href={bookmark.url} target="_blank" rel="noreferrer" className="text-blue-700 hover:underline">Open</a>{canEditBookmark(bookmark) ? <><button type="button" onClick={() => onEdit(bookmark)} className="text-zinc-700 hover:underline">Edit</button><button type="button" onClick={() => onDelete(bookmark)} className="text-red-700 hover:underline">Delete</button></> : null}</div>
        </article>
      ))}
    </section>
  </main>
);

const App: React.FC = () => {
  const [links, setLinks] = useState<LinkItem[]>(INITIAL_LINKS);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(SAMPLE_BOOKMARKS);
  const [dbStatus, setDbStatus] = useState<'LOADING' | 'CONNECTED' | 'DISCONNECTED'>('LOADING');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [activePage, setActivePage] = useState<'links' | 'bookmarks'>('links');
  const [bookmarkView, setBookmarkView] = useState<'LIST' | 'GALLERY'>('LIST');
  const [editingBookmark, setEditingBookmark] = useState<BookmarkItem | null>(null);
  const [bookmarkDraft, setBookmarkDraft] = useState<Omit<BookmarkItem, 'id'>>({ title: '', url: '', image_url: '', description: '', category: '', tags: '', scope: 'global' });
  const authPopupPollRef = useRef<number | null>(null);

  useEffect(() => {
    const basePath = import.meta.env.BASE_URL || '/lionship/';
    const normalizedBasePath = basePath.endsWith('/') ? basePath : `${basePath}/`;
    const currentPath = window.location.pathname.endsWith('/')
      ? window.location.pathname
      : `${window.location.pathname}/`;

    if (normalizedBasePath !== '/' && currentPath !== normalizedBasePath) {
      window.location.assign('/404.html');
    }
  }, []);

  useEffect(() => {
    const syncPageFromHash = () => {
      if (window.location.hash === '#bookmarks') {
        setActivePage('bookmarks');
        return;
      }
      setActivePage('links');
    };
    syncPageFromHash();
    window.addEventListener('hashchange', syncPageFromHash);
    return () => window.removeEventListener('hashchange', syncPageFromHash);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadLinks = async () => {
      try {
        const response = await fetch(apiUrl('/api/links'), {
          credentials: 'include',
        });

        if (!response.ok) throw new Error('DB not available');
        const data = await response.json();
        if (cancelled) return;

        setDbStatus('CONNECTED');
        if (data.length === 0) {
          const savedStr = localStorage.getItem('linkstream_links');
          const shouldSeedMasterList = Boolean(authUser?.isOwner);
          if (savedStr && shouldSeedMasterList) {
            const linksToSync = JSON.parse(savedStr);
            setLinks(linksToSync);

            if (Array.isArray(linksToSync) && linksToSync.length > 0) {
              await fetch(apiUrl('/api/links/batch'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ links: linksToSync })
              });
            }
          } else {
            setLinks([]);
          }
        } else {
          setLinks(data);
        }
      } catch (err) {
        if (cancelled) return;
        console.warn('Lionship auth/link load failed:', err);
        setDbStatus('DISCONNECTED');
        const saved = localStorage.getItem('linkstream_links');
        if (saved) {
          try {
            setLinks(JSON.parse(saved));
          } catch (e) {
            setLinks([]);
          }
        } else {
          setLinks([]);
        }
      }
    };

    void loadLinks();
    return () => {
      cancelled = true;
    };
  }, [authUser?.isOwner]);

  useEffect(() => {
    let cancelled = false;
    const loadBookmarks = async () => {
      try {
        const response = await fetch(apiUrl('/api/bookmarks'), { credentials: 'include' });
        if (!response.ok) throw new Error('Bookmark storage unavailable');
        const data = await response.json() as BookmarkItem[];
        if (!cancelled) setBookmarks(data.length > 0 ? data : SAMPLE_BOOKMARKS);
      } catch {
        if (!cancelled) setBookmarks(SAMPLE_BOOKMARKS);
      }
    };
    void loadBookmarks();
    return () => { cancelled = true; };
  }, [authUser?.id]);

  const loadAuthStatus = useCallback(async () => {
    try {
      const authResponse = await fetch(authUrl('/api/auth/status'), {
        credentials: 'include',
      });
      if (!authResponse.ok) {
        setAuthUser(null);
        return;
      }

      const authData = await authResponse.json() as AuthStatusResponse;
      const user = authData.user;
      if (user && user.isApproved && !user.isBlocked && !user.isDeleted) {
        setAuthUser(user);
      } else {
        setAuthUser(null);
      }
    } catch {
      setAuthUser(null);
    }
  }, []);

  useEffect(() => {
    void loadAuthStatus();
  }, [loadAuthStatus]);

  useEffect(() => {
    // We only rely on localStorage as a permanent backup when disconnected format
    if (dbStatus === 'DISCONNECTED') {
      localStorage.setItem('linkstream_links', JSON.stringify(links));
    }
  }, [links, dbStatus]);

  const [currentView, setCurrentView] = useState<'MAIN' | 'EDIT'>('MAIN');
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState({ title: '', url: '', acronym: '', category: '', tags: '', scope: 'global' as 'global' | 'personal' });
  const [newCategoryName, setNewCategoryName] = useState('');
  const [columnCount, setColumnCount] = useState(4);

  const navigateToPage = (page: 'links' | 'bookmarks') => {
    if (page === 'bookmarks') {
      window.location.hash = 'bookmarks';
    } else {
      window.history.pushState(null, '', window.location.pathname);
      setActivePage('links');
    }
    setCurrentView('MAIN');
    setEditingBookmark(null);
  };

  useEffect(() => {
    const updateColumns = () => {
      const width = window.innerWidth;
      const availableWidth = width - 72; // subtract padding (2 * 36px)
      const calculatedCols = Math.max(1, Math.floor((availableWidth + 16) / 346)); // 330px target card width + 16px gap
      setColumnCount(calculatedCols);
    };
    
    updateColumns();
    window.addEventListener('resize', updateColumns);
    return () => window.removeEventListener('resize', updateColumns);
  }, []);

  const handleEditClick = (link: LinkItem) => {
    setEditingLinkId(link.id);
    setEditFormData({
      title: link.title,
      url: link.url,
      acronym: link.acronym,
      category: link.category,
      tags: link.tags || '',
      scope: link.scope || 'global',
    });
    setNewCategoryName('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveEdit = async () => {
    const categoryVal = editFormData.category;
    let finalCategory = categoryVal;
    if (categoryVal === '__NEW__') {
      finalCategory = newCategoryName.trim();
    }
    
    if (!editFormData.title || !editFormData.url || !editFormData.acronym || !finalCategory) return;
    
    let updatedLinks;
    let newOrUpdatedLink;

    const payload = {
      title: editFormData.title,
      url: editFormData.url,
      acronym: editFormData.acronym,
      category: finalCategory,
      tags: editFormData.tags || '',
      scope: editFormData.scope
    };

    if (editingLinkId) {
      newOrUpdatedLink = { id: editingLinkId, ...payload } as LinkItem;
      updatedLinks = links.map(l => l.id === editingLinkId ? newOrUpdatedLink : l);
      
      if (dbStatus === 'CONNECTED') {
        await fetch(apiUrl(`/api/links/${editingLinkId}`), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(newOrUpdatedLink)
        }).catch(err => console.error(err));
      }
    } else {
      const newId = Date.now().toString();
      newOrUpdatedLink = { id: newId, ...payload } as LinkItem;
      updatedLinks = [...links, newOrUpdatedLink];

      if (dbStatus === 'CONNECTED') {
        await fetch(apiUrl('/api/links'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(newOrUpdatedLink)
        }).catch(err => console.error(err));
      }
    }
    
    setLinks(updatedLinks);
    setEditingLinkId(null);
    setEditFormData({ title: '', url: '', acronym: '', category: '', tags: '', scope: 'global' });
    setNewCategoryName('');
  };

  const handleDeleteLink = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this link?')) {
      if (dbStatus === 'CONNECTED') {
        await fetch(apiUrl(`/api/links/${id}`), {
          method: 'DELETE',
          credentials: 'include'
        }).catch(err => console.error(err));
      }

      setLinks(links.filter(l => l.id !== id));
      if (editingLinkId === id) {
        setEditingLinkId(null);
        setEditFormData({ title: '', url: '', acronym: '', category: '', tags: '', scope: 'global' });
        setNewCategoryName('');
      }
    }
  };

  const handleCancelEdit = () => {
    setEditingLinkId(null);
    setEditFormData({ title: '', url: '', acronym: '', category: '', tags: '', scope: 'global' });
    setNewCategoryName('');
  };

  const [sortKey, setSortKey] = useState<SortKey>('title');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [editSortKey, setEditSortKey] = useState<SortKey>('title');
  const [editSortOrder, setEditSortOrder] = useState<SortOrder>('asc');
  const [universalQuery, setUniversalQuery] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [searchEngine, setSearchEngine] = useState<SearchEngine>('GOOGLE');
  const [isHistoryVisible, setIsHistoryVisible] = useState(false);
  const [focusedHistoryIndex, setFocusedHistoryIndex] = useState(-1);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'CARDS' | 'LIST' | 'TAGS'>('CARDS');

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const canEditLinks = Boolean(authUser);
  const canCreateGlobal = Boolean(authUser?.isOwner);
  const canManageLink = (link: LinkItem) => {
    if (!authUser) return false;
    if (authUser.isOwner) return true;
    return Boolean(link.scope === 'personal' && link.owner_user_id === authUser.id);
  };

  const canManageBookmark = (bookmark: BookmarkItem) => {
    if (!authUser) return false;
    if (authUser.isOwner) return true;
    return Boolean(bookmark.scope === 'personal' && bookmark.owner_user_id === authUser.id);
  };

  const beginBookmarkEdit = (bookmark?: BookmarkItem) => {
    const next = bookmark || { id: '', title: '', url: '', image_url: '', description: '', category: '', tags: '', scope: authUser?.isOwner ? 'global' : 'personal' as const };
    setEditingBookmark(next);
    setBookmarkDraft({
      title: next.title,
      url: next.url,
      image_url: next.image_url || '',
      description: next.description || '',
      category: next.category || '',
      tags: next.tags || '',
      scope: next.scope || 'global',
      owner_user_id: next.owner_user_id || null,
    });
  };

  const saveBookmark = async () => {
    if (!editingBookmark || !bookmarkDraft.title.trim() || !bookmarkDraft.url.trim()) return;
    const isNew = !editingBookmark.id;
    const id = isNew ? `bookmark-${crypto.randomUUID()}` : editingBookmark.id;
    const nextBookmark: BookmarkItem = { id, ...bookmarkDraft };
    try {
      const response = await fetch(apiUrl(isNew ? '/api/bookmarks' : `/api/bookmarks/${encodeURIComponent(id)}`), {
        method: isNew ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(nextBookmark),
      });
      if (!response.ok) throw new Error('Bookmark could not be saved.');
      setBookmarks(current => isNew ? [...current, nextBookmark] : current.map(bookmark => bookmark.id === id ? nextBookmark : bookmark));
      setEditingBookmark(null);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Bookmark could not be saved.');
    }
  };

  const deleteBookmark = async (bookmark: BookmarkItem) => {
    if (!window.confirm(`Delete \"${bookmark.title}\"?`)) return;

    try {
      const response = await fetch(apiUrl(`/api/bookmarks/${encodeURIComponent(bookmark.id)}`), {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Bookmark could not be deleted.');
      setBookmarks(current => current.filter(currentBookmark => currentBookmark.id !== bookmark.id));
      if (editingBookmark?.id === bookmark.id) setEditingBookmark(null);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Bookmark could not be deleted.');
    }
  };
  const isPersonalDraft = editFormData.scope === 'personal';

  useEffect(() => {
    if (currentView !== 'EDIT' || editingLinkId) {
      return;
    }

    setEditFormData(current => {
      const nextScope = authUser?.isOwner ? 'global' : 'personal';
      if (current.scope === nextScope) {
        return current;
      }
      return { ...current, scope: nextScope };
    });
  }, [currentView, editingLinkId, authUser?.isOwner]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsHistoryVisible(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const uniqueCategories = useMemo(() => {
    const cats = Array.from(new Set(links.map(l => l.category))).sort();
    return ['ALL', ...cats];
  }, [links]);

  const sortedAndFilteredLinks = useMemo(() => {
    const filtered = selectedCategory === 'ALL' 
      ? links 
      : links.filter(link => link.category === selectedCategory);

    return [...filtered].sort((a, b) => {
      const valA = a[sortKey].toLowerCase();
      const valB = b[sortKey].toLowerCase();
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [links, sortKey, sortOrder, selectedCategory]);

  const linksByCategory = useMemo(() => {
    const grouped: Record<string, LinkItem[]> = {};
    links.forEach(link => {
      const cat = link.category || 'Uncategorized';
      if (!grouped[cat]) {
        grouped[cat] = [];
      }
      grouped[cat].push(link);
    });

    Object.keys(grouped).forEach(cat => {
      grouped[cat].sort((a, b) => {
        const valA = a[sortKey].toLowerCase();
        const valB = b[sortKey].toLowerCase();
        if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
    });

    return grouped;
  }, [links, sortKey, sortOrder]);

  const displayedCategories = useMemo(() => {
    const cats = Object.keys(linksByCategory).sort();
    if (selectedCategory === 'ALL') return cats;
    return cats.filter(cat => cat.toLowerCase() === selectedCategory.toLowerCase());
  }, [linksByCategory, selectedCategory]);

  const linksByTag = useMemo(() => {
    const grouped: Record<string, LinkItem[]> = {};
    links.forEach(link => {
      if (!link.tags) return;
      const tagsList = link.tags.split(',').map(t => t.trim().toUpperCase()).filter(Boolean);
      tagsList.forEach(tag => {
        if (!grouped[tag]) {
          grouped[tag] = [];
        }
        if (!grouped[tag].some(l => l.id === link.id)) {
          grouped[tag].push(link);
        }
      });
    });

    Object.keys(grouped).forEach(tag => {
      grouped[tag].sort((a, b) => {
        const valA = a[sortKey].toLowerCase();
        const valB = b[sortKey].toLowerCase();
        if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
    });

    return grouped;
  }, [links, sortKey, sortOrder]);

  const uniqueTags = useMemo(() => {
    return Object.keys(linksByTag).sort();
  }, [linksByTag]);

  const displayedTagsMap = useMemo(() => {
    const tagsToShow: Record<string, LinkItem[]> = {};
    uniqueTags.forEach(tag => {
      const tagLinks = linksByTag[tag] || [];
      const filtered = selectedCategory === 'ALL'
        ? tagLinks
        : tagLinks.filter(l => l.category === selectedCategory);
      if (filtered.length > 0) {
        tagsToShow[tag] = filtered;
      }
    });
    return tagsToShow;
  }, [uniqueTags, linksByTag, selectedCategory]);

  const shownLinksCount = useMemo(() => {
    if (viewMode === 'TAGS') {
      let total = 0;
      Object.keys(displayedTagsMap).forEach(tag => {
        total += displayedTagsMap[tag].length;
      });
      return total;
    }
    if (selectedCategory === 'ALL') return links.length;
    return links.filter(link => link.category === selectedCategory).length;
  }, [links, selectedCategory, viewMode, displayedTagsMap]);

  const categoryColumns = useMemo(() => {
    const cols: string[][] = Array.from({ length: columnCount }, () => []);
    displayedCategories.forEach((cat, index) => {
      cols[index % columnCount].push(cat);
    });
    return cols;
  }, [displayedCategories, columnCount]);

  const tagsColumns = useMemo(() => {
    const cols: string[][] = Array.from({ length: columnCount }, () => []);
    Object.keys(displayedTagsMap).forEach((tag, index) => {
      cols[index % columnCount].push(tag);
    });
    return cols;
  }, [displayedTagsMap, columnCount]);

  const toggleSelectCategory = (catLinks: LinkItem[]) => {
    const next = new Set(selectedIds);
    const allSelected = catLinks.every(link => next.has(link.id));
    
    if (allSelected) {
      catLinks.forEach(link => next.delete(link.id));
      setSelectedIds(next);
    } else {
      catLinks.forEach(link => next.add(link.id));
      setSelectedIds(next);
      
      const count = catLinks.length;
      if (window.confirm(`Open ${count} new tabs for this category?`)) {
        const query = universalQuery.trim();
        catLinks.forEach(link => {
          openLinkWithQuery(link, query);
        });
        catLinks.forEach(link => next.delete(link.id));
        setSelectedIds(next);
      }
    }
  };

  const toggleSelectTag = (tagLinks: LinkItem[]) => {
    const next = new Set(selectedIds);
    const allSelected = tagLinks.every(link => next.has(link.id));
    
    if (allSelected) {
      tagLinks.forEach(link => next.delete(link.id));
      setSelectedIds(next);
    } else {
      tagLinks.forEach(link => next.add(link.id));
      setSelectedIds(next);
      
      const count = tagLinks.length;
      if (window.confirm(`Open ${count} new tabs for this tag?`)) {
        const query = universalQuery.trim();
        tagLinks.forEach(link => {
          openLinkWithQuery(link, query);
        });
        tagLinks.forEach(link => next.delete(link.id));
        setSelectedIds(next);
      }
    }
  };

  const sortedEditLinks = useMemo(() => {
    return [...links].sort((a, b) => {
      const valA = a[editSortKey].toLowerCase();
      const valB = b[editSortKey].toLowerCase();
      if (valA < valB) return editSortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return editSortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [links, editSortKey, editSortOrder]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
  };

  const handleEditSort = (key: SortKey) => {
    if (editSortKey === key) {
      setEditSortOrder(editSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setEditSortKey(key);
      setEditSortOrder('asc');
    }
  };

  const openLinkWithQuery = (link: LinkItem, query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    const finalUrl = link.url.replace(/%s/g, encodeURIComponent(trimmed));
    window.open(finalUrl, '_blank');
  };

  const getSearchTerms = (query: string) => {
    return query
      .split(',')
      .map(term => term.trim())
      .filter(Boolean);
  };

  const toggleSelect = (link: LinkItem) => {
    const next = new Set(selectedIds);
    if (next.has(link.id)) {
      next.delete(link.id);
    } else {
      next.add(link.id);
    }
    setSelectedIds(next);
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  const addToHistory = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchHistory(prev => {
      const filtered = prev.filter(h => h !== trimmed);
      return [trimmed, ...filtered].slice(0, 15);
    });
  };

  const handleSubmit = (overrideQuery?: string) => {
    const query = (overrideQuery || universalQuery).trim();
    if (!query) return;
    const searchTerms = getSearchTerms(query);
    if (searchTerms.length === 0) return;

    if (selectedIds.size > 0) {
      links.forEach(link => {
        if (selectedIds.has(link.id)) {
          searchTerms.forEach(term => openLinkWithQuery(link, term));
        }
      });
    } else {
      const baseUrl = searchEngine === 'GOOGLE' 
        ? 'https://www.google.com/search?q=' 
        : 'https://www.bing.com/search?q=';
      searchTerms.forEach(term => window.open(`${baseUrl}${encodeURIComponent(term)}`, '_blank'));
    }

    addToHistory(query);
    setUniversalQuery('');
    deselectAll(); 
    setIsHistoryVisible(false);
  };

  const handleClear = () => {
    setUniversalQuery('');
    deselectAll(); 
  };

  const selectHistoryItem = (item: string) => {
    setUniversalQuery(item);
    setIsHistoryVisible(false);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (focusedHistoryIndex >= 0 && isHistoryVisible) {
        handleSubmit(searchHistory[focusedHistoryIndex]);
      } else {
        handleSubmit();
      }
    } else if (e.key === 'ArrowDown') {
      if (!isHistoryVisible && searchHistory.length > 0) {
        setIsHistoryVisible(true);
        setFocusedHistoryIndex(0);
      } else if (isHistoryVisible && focusedHistoryIndex < searchHistory.length - 1) {
        setFocusedHistoryIndex(prev => prev + 1);
      }
    } else if (e.key === 'ArrowUp') {
      if (isHistoryVisible) {
        if (focusedHistoryIndex > 0) {
          setFocusedHistoryIndex(prev => prev - 1);
        } else {
          setIsHistoryVisible(false);
          setFocusedHistoryIndex(-1);
        }
      }
    } else if (e.key === 'Escape') {
      setIsHistoryVisible(false);
      setFocusedHistoryIndex(-1);
    }
  };

  const handleResourceClick = (e: React.MouseEvent, link: LinkItem) => {
    e.preventDefault();
    const query = universalQuery.trim();

    if (query) {
      getSearchTerms(query).forEach(term => openLinkWithQuery(link, term));
      addToHistory(query);
      setUniversalQuery('');
    } else {
      const lastSlashIndex = link.url.lastIndexOf('/');
      const truncatedUrl = lastSlashIndex !== -1 
        ? link.url.substring(0, lastSlashIndex + 1) 
        : link.url;
      window.open(truncatedUrl, '_blank');
    }
  };
  const returnTo = `${window.location.origin}${window.location.pathname}${window.location.hash}`;
  const authSigninLink = `${AUTH_BASE_URL}/home?returnTo=${encodeURIComponent(returnTo)}`;
  const accountLink = authUser
    ? (authUser.isOwner || authUser.isAdmin ? `${AUTH_BASE_URL}/home?returnTo=${encodeURIComponent(returnTo)}` : 'https://jeffersonwm.com/account/')
    : authSigninLink;

  const stopAuthPopupPoll = useCallback(() => {
    if (authPopupPollRef.current !== null) {
      window.clearInterval(authPopupPollRef.current);
      authPopupPollRef.current = null;
    }
  }, []);

  const startAuthPopupPoll = useCallback((popup: Window | null) => {
    stopAuthPopupPoll();
    authPopupPollRef.current = window.setInterval(() => {
      if (!popup || popup.closed) {
        stopAuthPopupPoll();
        void loadAuthStatus();
      }
    }, 700);
  }, [loadAuthStatus, stopAuthPopupPoll]);

  const openCentralAuth = useCallback(() => {
    const url = new URL(`${AUTH_BASE_URL}/home`);
    url.searchParams.set('returnTo', returnTo);
    url.searchParams.set('popup', '1');

    const width = 440;
    const height = 620;
    const left = Math.max(0, Math.round(window.screenX + ((window.outerWidth - width) / 2)));
    const top = Math.max(0, Math.round(window.screenY + ((window.outerHeight - height) / 2)));
    const popup = window.open(
      url.toString(),
      'lionship-auth-popup',
      `width=${width},height=${height},left=${left},top=${top}`,
    );

    if (!popup) {
      window.location.assign(url.toString());
      return;
    }

    popup.focus();
    startAuthPopupPoll(popup);
  }, [returnTo, startAuthPopupPoll]);

  const handleSignOut = useCallback(async () => {
    try {
      await fetch(authUrl('/api/auth/logout'), {
        method: 'POST',
        credentials: 'include',
      });
    } finally {
      setAuthUser(null);
      window.location.assign('/lionship/');
    }
  }, []);

  useEffect(() => {
    if (!canEditLinks && currentView === 'EDIT') {
      setCurrentView('MAIN');
    }
  }, [canEditLinks, currentView]);

  useEffect(() => {
    return () => stopAuthPopupPoll();
  }, [stopAuthPopupPoll]);

  return (
    <div className="min-h-screen bg-[#fafafa] pt-[36px] pb-[36px] text-[#202522]">
      <div className="shell-gutters" aria-hidden="true">
        <div className="shell-gutter shell-gutter--left" />
        <div className="shell-gutter shell-gutter--right" />
      </div>
      {dbStatus === 'DISCONNECTED' && (
        <div className="border-b border-[#e5e5e5] bg-[#fff8db]/90 px-4 py-2 text-center font-heading text-[10px] font-bold uppercase tracking-widest text-[#8a6a1d]">
          Running in offline mode. The live API could not be reached, so this device is using local storage.
        </div>
      )}
      <header className="page-banner page-banner--top">
        <div className="page-banner__inner shell-frame">
          <button 
            onClick={() => navigateToPage('links')}
            className="page-banner__brand"
          >
            Lionship
          </button>
          <nav className="page-banner__nav" aria-label="Lionship pages">
            <button onClick={() => navigateToPage('links')} className={activePage === 'links' ? 'page-banner__button active' : 'page-banner__button'}>Links</button>
            {activePage === 'links' && canEditLinks ? (
              <button 
                onClick={() => setCurrentView(currentView === 'EDIT' ? 'MAIN' : 'EDIT')}
                className={currentView === 'EDIT' ? 'page-banner__button active' : 'page-banner__button'}
              >
                {currentView === 'EDIT' ? 'Done Editing' : 'Edit Links'}
              </button>
            ) : null}
            {authUser ? (
              <>
                <a
                  href={accountLink}
                  className="page-banner__link"
                >
                  {authUser.displayName || authUser.username}
                </a>
                <button
                  onClick={() => void handleSignOut()}
                  className="page-banner__button"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <button
                onClick={openCentralAuth}
                className="page-banner__button"
              >
                Sign in
              </button>
            )}
          </nav>
        </div>
      </header>

      {activePage === 'bookmarks' ? (
        <BookmarkHome
          bookmarks={bookmarks}
          view={bookmarkView}
          setView={setBookmarkView}
          canEdit={Boolean(authUser)}
          canEditBookmark={canManageBookmark}
          canCreateGlobal={Boolean(authUser?.isOwner)}
          editing={editingBookmark}
          draft={bookmarkDraft}
          onDraftChange={setBookmarkDraft}
          onAdd={() => beginBookmarkEdit()}
          onEdit={beginBookmarkEdit}
          onDelete={bookmark => void deleteBookmark(bookmark)}
          onCancel={() => setEditingBookmark(null)}
          onSave={() => void saveBookmark()}
        />
      ) : currentView === 'EDIT' && canEditLinks ? (
        <main className="shell-frame mt-[26px] max-w-4xl pb-20">
          <div className="mb-6 border border-[#d4d4d8] bg-white p-4 shadow-[0_18px_40px_rgba(15,23,42,0.08)]">
            <h2 className="mb-4 text-[12px] font-bold font-heading uppercase tracking-widest text-[#59615a]">
              {editingLinkId ? 'Edit Link' : 'Add New Link'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-500 mb-1">Name</label>
                <input type="text" value={editFormData.title} onChange={e => setEditFormData({...editFormData, title: e.target.value})} className="w-full border border-[#d4d4d8] bg-white px-2 py-1 text-[14px] font-heading focus:border-[#9faab4] focus:outline-none" />
              </div>
              <div>
                <label className="block text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-500 mb-1">URL (use %s for query)</label>
                <input type="text" value={editFormData.url} onChange={e => setEditFormData({...editFormData, url: e.target.value})} className="w-full border border-[#d4d4d8] bg-white px-2 py-1 text-[14px] font-heading focus:border-[#9faab4] focus:outline-none" />
              </div>
              <div>
                <label className="block text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-500 mb-1">Acronym</label>
                <input type="text" value={editFormData.acronym} onChange={e => setEditFormData({...editFormData, acronym: e.target.value})} className="w-full border border-[#d4d4d8] bg-white px-2 py-1 text-[14px] font-heading focus:border-[#9faab4] focus:outline-none" />
              </div>
              <div>
                <label className="block text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-500 mb-1">Category</label>
                <select 
                  value={editFormData.category} 
                  onChange={e => {
                    setEditFormData({...editFormData, category: e.target.value});
                    if (e.target.value !== '__NEW__') {
                      setNewCategoryName('');
                    }
                  }} 
                  className="w-full border border-[#d4d4d8] bg-white px-2 py-1.5 text-[14px] font-heading focus:border-[#9faab4] focus:outline-none"
                >
                  <option value="">-- Select Category --</option>
                  {uniqueCategories.filter(cat => cat !== 'ALL').map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                  <option value="__NEW__">Create New Category...</option>
                </select>
                {editFormData.category === '__NEW__' && (
                  <input 
                    type="text" 
                    placeholder="New Category Name" 
                    value={newCategoryName} 
                    onChange={e => setNewCategoryName(e.target.value)} 
                    className="mt-2 w-full border border-[#d4d4d8] bg-white px-2 py-1 text-[14px] font-heading focus:border-[#9faab4] focus:outline-none"
                  />
                )}
              </div>
            </div>
            <div className="mb-4">
              <label className="block text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-500 mb-1">Tags (comma-separated)</label>
              <input 
                type="text" 
                value={editFormData.tags} 
                onChange={e => setEditFormData({...editFormData, tags: e.target.value})} 
                className="w-full border border-[#d4d4d8] bg-white px-2 py-1 text-[14px] font-heading focus:border-[#9faab4] focus:outline-none"
                placeholder="e.g. WORK, REFERENCE, TOOLS" 
              />
            </div>
            <div className="mb-4">
              <label className="block text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-500 mb-1">Scope</label>
              {canCreateGlobal ? (
                <select
                  value={editFormData.scope}
                  onChange={e => setEditFormData({...editFormData, scope: e.target.value as 'global' | 'personal'})}
                  className="w-full border border-[#d4d4d8] bg-white px-2 py-1.5 text-[14px] font-heading focus:border-[#9faab4] focus:outline-none"
                >
                  <option value="global">Global master list</option>
                  <option value="personal">Personal admin links</option>
                </select>
              ) : (
                <div className="w-full border border-[#d4d4d8] bg-[#f8fafc] px-2 py-1.5 text-[14px] font-heading text-zinc-500">
                  Personal admin links only
                </div>
              )}
              <p className="mt-1 text-[10px] font-heading uppercase tracking-widest text-zinc-400">
                Global links stay owner-managed. Admin links stay tied to your account.
              </p>
            </div>
            <div className="flex gap-2">
              <button onClick={handleSaveEdit} className="border border-[#202522] bg-[#202522] px-4 py-1 font-heading text-[10px] font-bold uppercase tracking-widest text-[#fafafa] transition-colors hover:bg-[#3f4a41] hover:border-[#3f4a41]">
                {editingLinkId ? 'Save Changes' : 'Add Link'}
              </button>
              {editingLinkId && (
                <button onClick={handleCancelEdit} className="border border-[#d4d4d8] px-4 py-1 font-heading text-[10px] font-bold uppercase tracking-widest text-[#202522] transition-colors hover:border-[#9faab4] hover:bg-[#fafafa]">
                  Cancel
                </button>
              )}
            </div>
          </div>

          <div className="border-t border-[#e5e5e5] pt-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-[12px] font-bold font-heading uppercase tracking-widest text-[#59615a]">Existing Links</h2>
              <div className="flex gap-4">
                <button 
                  onClick={() => handleEditSort('title')}
                  className={`text-[10px] font-bold font-heading uppercase tracking-widest ${editSortKey === 'title' ? 'text-black underline' : 'text-zinc-400 hover:text-black'}`}
                >
                  Sort by Name {editSortKey === 'title' && (editSortOrder === 'asc' ? '↑' : '↓')}
                </button>
                <button 
                  onClick={() => handleEditSort('acronym')}
                  className={`text-[10px] font-bold font-heading uppercase tracking-widest ${editSortKey === 'acronym' ? 'text-black underline' : 'text-zinc-400 hover:text-black'}`}
                >
                  Sort by Acronym {editSortKey === 'acronym' && (editSortOrder === 'asc' ? '↑' : '↓')}
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              {sortedEditLinks.map(link => (
                <div key={link.id} className="flex items-center justify-between border border-[#d4d4d8] bg-white p-2 transition-colors hover:border-[#9faab4]">
                  <div className="flex flex-col overflow-hidden">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-bold text-[14px]">{link.title}</span>
                      <span className="text-[10px] font-heading uppercase tracking-widest text-zinc-500 bg-zinc-100 px-1">{link.acronym}</span>
                      <span className="text-[10px] font-heading uppercase tracking-widest text-zinc-500">{link.category}</span>
                      <span className={`text-[10px] font-heading uppercase tracking-widest px-1 ${link.scope === 'personal' ? 'bg-blue-50 text-blue-700' : 'bg-zinc-100 text-zinc-500'}`}>
                        {link.scope === 'personal' ? 'Personal' : 'Global'}
                      </span>
                      {link.tags && link.tags.split(',').map(t => t.trim()).filter(Boolean).map((t, idx) => (
                        <span key={idx} className="text-[9px] font-heading uppercase tracking-wider bg-blue-50 text-blue-800 px-1.5 py-0.5 border border-blue-200">
                          {t}
                        </span>
                      ))}
                    </div>
                    <span className="text-[11px] text-zinc-400 truncate mt-0.5">{link.url}</span>
                  </div>
                  <div className="flex gap-2 ml-4 shrink-0">
                    {canManageLink(link) ? (
                      <>
                        <button onClick={() => handleEditClick(link)} className="text-[10px] font-bold font-heading uppercase tracking-widest text-blue-600 hover:underline">Edit</button>
                        <button onClick={() => handleDeleteLink(link.id)} className="text-[10px] font-bold font-heading uppercase tracking-widest text-red-600 hover:underline">Delete</button>
                      </>
                    ) : (
                      <span className="text-[10px] font-heading uppercase tracking-widest text-zinc-400">View only</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </main>
      ) : (
        <>
      <div className="shell-frame mt-4 max-w-full" ref={containerRef}>
        <div className="mb-2 w-full max-w-[600px] relative">
          <div className="flex justify-between items-end mb-0.5 min-h-[16px]">
            <div className="flex items-center gap-4">
              <label className="text-[10px] font-bold font-heading uppercase tracking-[0.1em] text-zinc-500">
                Query Placeholder (%s)
              </label>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setSearchEngine('GOOGLE')}
                  className={`text-[10px] font-bold font-heading uppercase tracking-widest transition-colors ${searchEngine === 'GOOGLE' ? 'text-black underline decoration-2' : 'text-zinc-400 hover:text-black'}`}
                >
                  GOOGLE
                </button>
                <button 
                  onClick={() => setSearchEngine('BING')}
                  className={`text-[10px] font-bold font-heading uppercase tracking-widest transition-colors ${searchEngine === 'BING' ? 'text-black underline decoration-2' : 'text-zinc-400 hover:text-black'}`}
                >
                  BING
                </button>
              </div>
            </div>
            {searchHistory.length > 0 && !isHistoryVisible && (
               <span className="text-[9px] font-bold font-heading uppercase tracking-widest text-zinc-300 pointer-events-none">
                 Press ↓ for History
               </span>
            )}
          </div>
          
          <div className="flex flex-wrap gap-x-4 gap-y-1 mb-2">
            {uniqueCategories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`text-[10px] font-bold font-heading uppercase tracking-[0.1em] transition-colors ${selectedCategory === cat ? 'text-black underline decoration-2' : 'text-zinc-500 hover:text-black'}`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-end gap-2 relative">
            <input 
              ref={inputRef}
              type="text"
              autoComplete="off"
              className="flex-1 border-b border-[#202522] bg-transparent px-0.5 py-0.5 text-[18px] md:text-[20px] font-heading transition-all placeholder:text-zinc-300 focus:border-[#9faab4] focus:outline-none"
              placeholder="Search term..."
              value={universalQuery}
              onChange={(e) => {
                setUniversalQuery(e.target.value);
                setIsHistoryVisible(false);
              }}
              onKeyDown={handleInputKeyDown}
              onFocus={() => { if (searchHistory.length > 0 && universalQuery === '') setIsHistoryVisible(false); }}
              autoFocus
            />
            <button 
              onClick={handleClear}
              className="mb-[1px] border border-[#d4d4d8] px-4 py-1 font-heading text-[10px] font-bold uppercase tracking-widest text-[#202522] transition-colors hover:border-[#9faab4] hover:bg-[#fafafa]"
            >
              Clear
            </button>
            <button 
              onClick={() => handleSubmit()}
              className="mb-[1px] border border-[#202522] bg-[#202522] px-4 py-1 font-heading text-[10px] font-bold uppercase tracking-widest text-[#fafafa] transition-colors hover:border-[#3f4a41] hover:bg-[#3f4a41]"
            >
              Submit
            </button>

            {/* Custom Dropdown for History */}
            {isHistoryVisible && searchHistory.length > 0 && (
              <div className="absolute top-full left-0 right-[150px] z-[60] mt-1 max-h-[200px] overflow-y-auto border border-[#d4d4d8] bg-white shadow-[0_18px_40px_rgba(15,23,42,0.12)]">
                <div className="border-b border-zinc-200 bg-[#fafafa] px-2 py-1">
                  <span className="text-[9px] font-bold font-heading text-zinc-500 uppercase tracking-widest">Recent Searches (15)</span>
                </div>
                {searchHistory.map((h, i) => (
                  <div 
                    key={i}
                    onClick={() => selectHistoryItem(h)}
                    onMouseEnter={() => setFocusedHistoryIndex(i)}
                    className={`px-3 py-2 text-[14px] font-heading cursor-pointer transition-colors border-b border-zinc-50 last:border-0 ${focusedHistoryIndex === i ? 'bg-zinc-200 text-black' : 'text-zinc-600 hover:bg-zinc-100'}`}
                  >
                    {h}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-4 mt-3 justify-start items-center">
            <span className="text-[10px] font-bold font-heading uppercase tracking-[0.1em] text-zinc-500">View Layout:</span>
            <button 
              onClick={() => setViewMode('CARDS')}
              className={`text-[10px] font-bold font-heading uppercase tracking-widest transition-colors ${viewMode === 'CARDS' ? 'text-black underline decoration-2' : 'text-zinc-400 hover:text-black'}`}
            >
              CARDS
            </button>
            <button 
              onClick={() => setViewMode('LIST')}
              className={`text-[10px] font-bold font-heading uppercase tracking-widest transition-colors ${viewMode === 'LIST' ? 'text-black underline decoration-2' : 'text-zinc-400 hover:text-black'}`}
            >
              LIST
            </button>
            <button 
              onClick={() => setViewMode('TAGS')}
              className={`text-[10px] font-bold font-heading uppercase tracking-widest transition-colors ${viewMode === 'TAGS' ? 'text-black underline decoration-2' : 'text-zinc-400 hover:text-black'}`}
            >
              TAGS
            </button>
          </div>
        </div>
      </div>

      <main className="shell-frame mt-[20px] max-w-full pb-16">
        {viewMode === 'LIST' && (
          <div className="border border-[#d4d4d8] bg-white p-4 shadow-[0_18px_40px_rgba(15,23,42,0.06)]">
            <div className="grid grid-cols-[70px_40px_1fr] gap-x-2 mb-0 items-center">
              <button 
                onClick={() => handleSort('acronym')}
                className={`text-left text-[10px] font-bold font-heading uppercase tracking-widest transition-colors ${sortKey === 'acronym' ? 'text-black underline decoration-2' : 'text-zinc-400 hover:text-black'}`}
              >
                ACR {sortKey === 'acronym' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>
              
              <div className="flex flex-col items-center">
                <span className="text-center text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-400 select-none">
                  SEL
                </span>
              </div>

              <button 
                onClick={() => handleSort('title')}
                className={`text-left text-[10px] font-bold font-heading uppercase tracking-widest transition-colors ${sortKey === 'title' ? 'text-black underline decoration-2' : 'text-zinc-400 hover:text-black'}`}
              >
                RESOURCE {sortKey === 'title' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>
            </div>

            <div className="pt-0.5">
              {Array.from({ length: Math.ceil(sortedAndFilteredLinks.length / 5) }, (_, groupIndex) => {
                const groupLinks = sortedAndFilteredLinks.slice(groupIndex * 5, groupIndex * 5 + 5);
                const bandClass = groupIndex % 2 === 0 ? 'bg-white' : 'bg-[#f7f7f5]';

                return (
                  <div key={groupIndex} className={`${bandClass} py-0.5`}>
                    <div className="grid grid-cols-[70px_40px_1fr] gap-x-2 gap-y-0 items-center">
                      {groupLinks.map((link) => {
                        const isSelected = selectedIds.has(link.id);

                        return (
                          <React.Fragment key={link.id}>
                            <span className="text-[14px] leading-none text-zinc-400 select-none font-heading uppercase tracking-tighter self-center">
                              {link.acronym.toUpperCase()}
                            </span>

                            <div className="flex justify-center items-center h-full">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelect(link)}
                                className="w-5 h-5 border-zinc-400 rounded-none cursor-pointer accent-black"
                              />
                            </div>

                            <div className="py-[0px]">
                              <a
                                href={link.url.replace(/%s/g, encodeURIComponent(universalQuery || ''))}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => handleResourceClick(e, link)}
                                className={`text-[12px] md:text-[13px] leading-[1.2] transition-colors inline-block align-middle ${isSelected ? 'text-blue-600 font-bold' : 'text-black hover:text-zinc-500'}`}
                              >
                                {link.title}
                              </a>
                            </div>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {viewMode === 'CARDS' && (
          <div 
            className="grid gap-4 items-start"
            style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
          >
            {categoryColumns.map((colCats, colIdx) => (
              <div key={colIdx} className="flex flex-col gap-4">
                {colCats.map(cat => {
                  const catLinks = linksByCategory[cat] || [];
                  if (catLinks.length === 0) return null;

                  return (
                    <div key={cat} className="border border-[#d4d4d8] bg-white p-4 shadow-[0_18px_40px_rgba(15,23,42,0.06)]">
                      <h3 className="text-xs font-bold font-heading uppercase tracking-widest mb-1.5">
                        {cat.toUpperCase()}
                      </h3>

                      {/* Scoped column headers inside the card */}
                      <div className="grid grid-cols-[70px_40px_1fr] gap-x-2 mb-0 items-center">
                        <button 
                          onClick={() => handleSort('acronym')}
                          className={`text-left text-[10px] font-bold font-heading uppercase tracking-widest transition-colors ${sortKey === 'acronym' ? 'text-black underline decoration-2' : 'text-zinc-400 hover:text-black'}`}
                        >
                          ACR {sortKey === 'acronym' && (sortOrder === 'asc' ? '↑' : '↓')}
                        </button>
                        
                        <button 
                          onClick={() => toggleSelectCategory(catLinks)}
                          className="text-center text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-400 hover:text-black transition-colors select-none"
                        >
                          SEL
                        </button>

                        <button 
                          onClick={() => handleSort('title')}
                          className={`text-left text-[10px] font-bold font-heading uppercase tracking-widest transition-colors ${sortKey === 'title' ? 'text-black underline decoration-2' : 'text-zinc-400 hover:text-black'}`}
                        >
                          RESOURCE {sortKey === 'title' && (sortOrder === 'asc' ? '↑' : '↓')}
                        </button>
                      </div>

                      {/* List of links inside the card */}
                      <div className="grid grid-cols-[70px_40px_1fr] gap-x-2 gap-y-0 items-center pt-0.5">
                        {catLinks.map((link) => {
                          const isSelected = selectedIds.has(link.id);
                          
                          return (
                            <React.Fragment key={link.id}>
                              <span className="text-[14px] leading-none text-zinc-400 select-none font-heading uppercase tracking-tighter self-center truncate" title={link.acronym}>
                                {link.acronym.toUpperCase()}
                              </span>

                              <div className="flex justify-center items-center h-full">
                                <input 
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleSelect(link)}
                                  className="w-5 h-5 border-zinc-400 rounded-none cursor-pointer accent-black"
                                />
                              </div>

                              <div className="py-[0px] min-w-0">
                                <a
                                  href={link.url.replace(/%s/g, encodeURIComponent(universalQuery || ''))}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => handleResourceClick(e, link)}
                                  className={`text-[12px] md:text-[13px] leading-[1.2] transition-colors inline-block align-middle truncate w-full ${isSelected ? 'text-blue-600 font-bold' : 'text-black hover:text-zinc-500'}`}
                                  title={link.title}
                                >
                                  {link.title}
                                </a>
                              </div>
                            </React.Fragment>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {viewMode === 'TAGS' && (
          <div 
            className="grid gap-4 items-start"
            style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
          >
            {tagsColumns.map((colTags, colIdx) => (
              <div key={colIdx} className="flex flex-col gap-4">
                {colTags.map(tag => {
                  const tagLinks = displayedTagsMap[tag] || [];
                  if (tagLinks.length === 0) return null;

                  return (
                    <div key={tag} className="border border-[#d4d4d8] bg-white p-4 shadow-[0_18px_40px_rgba(15,23,42,0.06)]">
                      <h3 className="text-xs font-bold font-heading uppercase tracking-widest mb-1.5 text-blue-700">
                        {tag}
                      </h3>

                      {/* Scoped column headers inside the card */}
                      <div className="grid grid-cols-[70px_40px_1fr] gap-x-2 mb-1 border-b border-zinc-300 pb-0.5 items-center">
                        <button 
                          onClick={() => handleSort('acronym')}
                          className={`text-left text-[10px] font-bold font-heading uppercase tracking-widest transition-colors ${sortKey === 'acronym' ? 'text-black underline decoration-2' : 'text-zinc-400 hover:text-black'}`}
                        >
                          ACR {sortKey === 'acronym' && (sortOrder === 'asc' ? '↑' : '↓')}
                        </button>
                        
                        <button 
                          onClick={() => toggleSelectTag(tagLinks)}
                          className="text-center text-[10px] font-bold font-heading uppercase tracking-widest text-zinc-400 hover:text-black transition-colors select-none"
                        >
                          SEL
                        </button>

                        <button 
                          onClick={() => handleSort('title')}
                          className={`text-left text-[10px] font-bold font-heading uppercase tracking-widest transition-colors ${sortKey === 'title' ? 'text-black underline decoration-2' : 'text-zinc-400 hover:text-black'}`}
                        >
                          RESOURCE {sortKey === 'title' && (sortOrder === 'asc' ? '↑' : '↓')}
                        </button>
                      </div>

                      {/* List of links inside the card */}
                      <div className="grid grid-cols-[70px_40px_1fr] gap-x-2 gap-y-0 items-center pt-1">
                        {tagLinks.map((link, idx) => {
                          const isSelected = selectedIds.has(link.id);
                          
                          return (
                            <React.Fragment key={`${link.id}-${idx}`}>
                              <span className="text-[14px] leading-none text-zinc-400 select-none font-heading uppercase tracking-tighter self-center truncate" title={link.acronym}>
                                {link.acronym.toUpperCase()}
                              </span>

                              <div className="flex justify-center items-center h-full">
                                <input 
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleSelect(link)}
                                  className="w-5 h-5 border-zinc-400 rounded-none cursor-pointer accent-black"
                                />
                              </div>

                              <div className="py-[0px] min-w-0">
                                <a
                                  href={link.url.replace(/%s/g, encodeURIComponent(universalQuery || ''))}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => handleResourceClick(e, link)}
                                  className={`text-[12px] md:text-[13px] leading-[1.2] transition-colors inline-block align-middle truncate w-full ${isSelected ? 'text-blue-600 font-bold' : 'text-black hover:text-zinc-500'}`}
                                  title={link.title}
                                >
                                  {link.title}
                                </a>
                              </div>
                            </React.Fragment>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </main>
      </>
      )}

      <footer className="page-banner page-banner--bottom">
        <div className="page-banner__inner shell-frame">
          <span aria-hidden="true" />
          <p className="page-banner__copyright">
            &copy; {new Date().getFullYear()}{' '}
            <a
              href="https://jeffersonwm.com"
              target="_blank"
              rel="noopener noreferrer"
              className="page-banner__copyright-link page-banner__copyright-link--primary"
            >
              Jefferson Williams
            </a>
            . All rights reserved.{' '}
            <a
              href="https://github.com/wmjefferson/jeffersonwm"
              target="_blank"
              rel="noopener noreferrer"
              className="page-banner__copyright-link"
            >
              GitHub
            </a>
            .
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
