import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Edit2, Plus, Copy, Check, FileText, Trash2,
  ArrowUp, ArrowDown, RotateCcw,
  FileSpreadsheet, CornerDownLeft, ArrowRightToLine, Indent,
  Sun, Moon, Lock, Download, Upload, Layers, ChevronDown, ChevronUp,
  Send, Sliders, X, Save
} from 'lucide-react';
import {
  Paragraph,
  Spacing,
  FontSize,
  FontFamily,
  InputDirection,
  ThemeMode,
  AuthStatusResponse,
  RebellionRole,
  RebellionPermissions,
  RebellionFormTemplate,
  CanvasItemConfig,
  CanvasItemType,
  WorksheetPage,
  SavedWorksheet,
} from './types';
import {
  downloadTextFile,
  parseRebellionCsvImport,
  parseRebellionJsonImport,
  parseRebellionMarkdownImport,
  serializeRebellionCsv,
  serializeRebellionJson,
  serializeRebellionMarkdown,
} from './utils/exchange';
import {
  BUILTIN_FORM_TEMPLATES,
  findNextOpenGridPosition,
  isDefaultFormTitle,
  loadCustomFormTemplates,
  loadSavedWorksheets,
  loadSelectedFormId,
  loadTemplateOverrides,
  saveCustomFormTemplates,
  saveSavedWorksheets,
  saveSelectedFormId,
  saveTemplateOverrides,
} from './forms/templates';
import DBSheetView from './components/DBSheetView';
import CanvasWorkspace from './components/CanvasWorkspace';
import FormsDirectoryView from './components/FormsDirectoryView';
import TemplateEditPanel, {
  CANVAS_PALETTE_PRESETS,
  PalettePreset,
} from './components/TemplateEditPanel';

const API_BASE_URL = (() => {
  const configured = (import.meta.env.VITE_REBELLION_API_BASE_URL || '').trim();
  if (configured) return configured.replace(/\/$/, '');
  if (typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)) {
    return '';
  }
  return import.meta.env.PROD ? 'https://api-rebellion.jeffersonwm.com' : '';
})();

const apiUrl = (path: string) => `${API_BASE_URL}${path}`;

export default function App() {
  // Theme state (Clionidae Peri/Auth Dark & Light tokens)
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('rebellion_theme_mode');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore
    }
    return 'dark';
  });

  useEffect(() => {
    try {
      localStorage.setItem('rebellion_theme_mode', themeMode);
    } catch {
      // ignore
    }
    if (themeMode === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
      document.body.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
      document.body.removeAttribute('data-theme');
    }
  }, [themeMode]);

  // Central Auth State
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const authPopupPollRef = useRef<number | null>(null);

  const authBaseUrl = (authStatus?.authBaseUrl || import.meta.env.VITE_AUTH_BASE_URL || 'https://auth.jeffersonwm.com').replace(/\/$/, '');
  const authOrigin = useMemo(() => {
    try {
      return new URL(authBaseUrl).origin;
    } catch {
      return 'https://auth.jeffersonwm.com';
    }
  }, [authBaseUrl]);

  const stopAuthPopupPoll = useCallback(() => {
    if (authPopupPollRef.current !== null) {
      window.clearInterval(authPopupPollRef.current);
      authPopupPollRef.current = null;
    }
  }, []);

  const loadAuthStatus = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/auth/status'), {
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error('Unable to reach Rebellion authentication endpoint.');
      }
      const data = (await res.json()) as AuthStatusResponse;
      setAuthStatus(data);
      setAuthError('');
    } catch (err) {
      setAuthStatus(null);
      setAuthError(err instanceof Error ? err.message : 'Authentication service is unavailable.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAuthStatus();
  }, [loadAuthStatus]);

  const startAuthPopupPoll = useCallback((popup: Window | null) => {
    stopAuthPopupPoll();
    authPopupPollRef.current = window.setInterval(() => {
      if (!popup || popup.closed) {
        stopAuthPopupPoll();
        void loadAuthStatus();
      }
    }, 700);
  }, [loadAuthStatus, stopAuthPopupPoll]);

  const buildCentralAuthUrl = (mode: 'login' | 'register' = 'login') => {
    const url = new URL(authBaseUrl);
    url.searchParams.set('returnTo', window.location.href);
    if (mode === 'register') {
      url.searchParams.set('mode', 'register');
    }
    return url;
  };

  const openCentralAuth = (mode: 'login' | 'register' = 'login', popupMode = true) => {
    const url = buildCentralAuthUrl(mode);
    if (!popupMode) {
      window.location.assign(url.toString());
      return;
    }

    url.searchParams.set('popup', '1');
    const width = 440;
    const height = 620;
    const left = Math.max(0, Math.round(window.screenX + ((window.outerWidth - width) / 2)));
    const top = Math.max(0, Math.round(window.screenY + ((window.outerHeight - height) / 2)));
    const popup = window.open(
      url.toString(),
      'rebellion-auth-popup',
      `width=${width},height=${height},left=${left},top=${top}`,
    );

    if (!popup) {
      window.location.assign(url.toString());
      return;
    }

    popup.focus();
    startAuthPopupPoll(popup);
  };

  const handleSignOut = async () => {
    try {
      await fetch(apiUrl('/api/auth/logout'), {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // ignore relay error and reload status
    } finally {
      await loadAuthStatus();
    }
  };

  useEffect(() => {
    const handleAuthSuccess = (event: MessageEvent) => {
      if (event.origin !== authOrigin) return;
      if (event.data?.type !== 'auth:success') return;

      stopAuthPopupPoll();
      void loadAuthStatus();
    };

    window.addEventListener('message', handleAuthSuccess);
    return () => {
      stopAuthPopupPoll();
      window.removeEventListener('message', handleAuthSuccess);
    };
  }, [authOrigin, loadAuthStatus, stopAuthPopupPoll]);

  const requireAuth = authStatus?.requireAuth ?? true;
  const activeUser = authStatus?.user ?? null;
  const role: RebellionRole = authStatus?.role ?? (() => {
    if (!requireAuth) return 'owner';
    if (!activeUser || !authStatus?.hasAccess) return 'visitor';
    if (activeUser.isOwner) return 'owner';
    if (activeUser.isAdmin) return 'admin';
    return 'user';
  })();
  const permissions: RebellionPermissions = authStatus?.permissions ?? {
    canAccessApp: role !== 'visitor',
    canWriteEntries: role !== 'visitor',
    canImportExport: role !== 'visitor',
    canManageForms: role === 'owner' || role === 'admin',
    canManageAll: role === 'owner',
  };
  const roleLabel =
    role === 'owner'
      ? 'Owner'
      : role === 'admin'
        ? 'Admin'
        : role === 'user'
          ? 'User'
          : 'Visitor';
  const hasRebellionAccess = requireAuth ? permissions.canAccessApp : true;
  const holdInitialShellForAuth = authLoading && !authStatus && !authError;
  const showAuthGate = !holdInitialShellForAuth && (Boolean(authError) || !hasRebellionAccess);

  const accountLink = activeUser
    ? (activeUser.isAdmin || activeUser.isOwner
        ? buildCentralAuthUrl().toString()
        : 'https://jeffersonwm.com/account/')
    : null;

  // Worksheet Templates, Multi-Page State & Snap-Grid Builder
  const [viewMode, setViewMode] = useState<'home' | 'forms' | 'editor' | 'sheet'>('home');
  const [isTemplateEditOpen, setIsTemplateEditOpen] = useState<boolean>(false);
  const [selectedCanvasItemId, setSelectedCanvasItemId] = useState<string | null>(null);
  const [savedWorksheets, setSavedWorksheets] = useState<SavedWorksheet[]>(() => loadSavedWorksheets());
  const [activeSaveId, setActiveSaveId] = useState<string | null>(null);
  const [customForms, setCustomForms] = useState<RebellionFormTemplate[]>(() => loadCustomFormTemplates());
  const [templateOverrides, setTemplateOverrides] = useState<Record<string, RebellionFormTemplate>>(() =>
    loadTemplateOverrides(),
  );
  const allForms = useMemo(
    () => [
      ...BUILTIN_FORM_TEMPLATES.map((tpl) => templateOverrides[tpl.id] || tpl),
      ...customForms,
    ],
    [templateOverrides, customForms],
  );
  const builtinIds = useMemo(() => BUILTIN_FORM_TEMPLATES.map((tpl) => tpl.id), []);
  const overriddenIds = useMemo(() => Object.keys(templateOverrides), [templateOverrides]);
  const [activeFormId, setActiveFormId] = useState<string>(() => loadSelectedFormId());

  useEffect(() => {
    const viewSuffix =
      viewMode === 'forms'
        ? ' — Forms'
        : viewMode === 'editor'
          ? ' — Editor'
          : viewMode === 'sheet'
            ? ' — DB Sheet'
            : '';
    document.title = `Rebellion${viewSuffix}`;
  }, [viewMode]);
  const activeForm = useMemo(
    () => allForms.find((form) => form.id === activeFormId) || allForms[0],
    [allForms, activeFormId],
  );
  const isActiveBuiltin = useMemo(
    () => BUILTIN_FORM_TEMPLATES.some((tpl) => tpl.id === activeForm.id),
    [activeForm.id],
  );
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [showWorksheetFields, setShowWorksheetFields] = useState<boolean>(true);
  const [showStagingTray, setShowStagingTray] = useState<boolean>(false);
  const [titles, setTitles] = useState<string[]>(() => {
    const overrides = loadTemplateOverrides();
    const initialAll = [
      ...BUILTIN_FORM_TEMPLATES.map((tpl) => overrides[tpl.id] || tpl),
      ...loadCustomFormTemplates(),
    ];
    const initialForm = initialAll.find((f) => f.id === loadSelectedFormId()) || initialAll[0];
    return [initialForm.defaultSheetTitle];
  });
  const [editingTitleIndex, setEditingTitleIndex] = useState<number | null>(null);
  const [editingTitleText, setEditingTitleText] = useState("");
  const importInputRef = useRef<HTMLInputElement>(null);
  const [exchangeNotice, setExchangeNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [pages, setPages] = useState<WorksheetPage[]>(() => [
    {
      id: 'page-1',
      name: 'Page 1',
      canvasValues: {},
      stagedParagraphs: [],
      committedStandard: [],
      committedSpecial: [],
    },
  ]);
  const [activePageId, setActivePageId] = useState<string>('page-1');
  const activePage = useMemo(
    () => pages.find((page) => page.id === activePageId) || pages[0],
    [pages, activePageId],
  );
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [editingPageName, setEditingPageName] = useState<string>('');

  const paragraphs = activePage.stagedParagraphs;
  const committedStandard = activePage.committedStandard;
  const committedSpecial = activePage.committedSpecial;

  const updateActivePage = useCallback(
    (updater: (page: WorksheetPage) => WorksheetPage) => {
      setPages((prev) => prev.map((p) => (p.id === activePage.id ? updater(p) : p)));
    },
    [activePage.id],
  );

  const setParagraphs: React.Dispatch<React.SetStateAction<Paragraph[]>> = useCallback(
    (action) => {
      updateActivePage((page) => ({
        ...page,
        stagedParagraphs: typeof action === 'function' ? action(page.stagedParagraphs) : action,
      }));
    },
    [updateActivePage],
  );

  const setCommittedStandard: React.Dispatch<React.SetStateAction<Paragraph[]>> = useCallback(
    (action) => {
      updateActivePage((page) => ({
        ...page,
        committedStandard: typeof action === 'function' ? action(page.committedStandard) : action,
      }));
    },
    [updateActivePage],
  );

  const setCommittedSpecial: React.Dispatch<React.SetStateAction<Paragraph[]>> = useCallback(
    (action) => {
      updateActivePage((page) => ({
        ...page,
        committedSpecial: typeof action === 'function' ? action(page.committedSpecial) : action,
      }));
    },
    [updateActivePage],
  );

  const [currentInput, setCurrentInput] = useState("");

  const [spacing, setSpacing] = useState<Spacing>(() => activeForm.defaultSpacing);
  const [fontSize, setFontSize] = useState<FontSize>(() => activeForm.defaultFontSize);
  const [fontFamily, setFontFamily] = useState<FontFamily>(() => activeForm.defaultFontFamily);
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [inputDirection, setInputDirection] = useState<InputDirection>('bottom');
  const [enterCreatesLineBreak, setEnterCreatesLineBreak] = useState(false);
  const [tabCreatesIndent, setTabCreatesIndent] = useState(false);

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText, setEditingText] = useState("");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [editingCommitted, setEditingCommitted] = useState<{ type: 'standard' | 'special'; index: number } | null>(null);
  const [editingCommittedText, setEditingCommittedText] = useState("");

  const saveTitleEdit = () => {
    if (editingTitleIndex !== null) {
      const newTitles = [...titles];
      if (editingTitleText.trim() === "") {
        if (newTitles.length > 1) {
          newTitles.splice(editingTitleIndex, 1);
        } else {
          newTitles[editingTitleIndex] = "Untitled";
        }
      } else {
        newTitles[editingTitleIndex] = editingTitleText.trim();
      }
      setTitles(newTitles);
      setEditingTitleIndex(null);
    }
  };

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const processFiles = (files: FileList | File[], isSpecial: boolean) => {
    const newParagraphs: Paragraph[] = [];

    Array.from(files).forEach(file => {
      const isImage = file.type.startsWith('image/');
      const url = URL.createObjectURL(file);

      newParagraphs.push({
        text: isImage ? "" : file.name,
        isSpecial,
        fontSize,
        fontFamily,
        isBold,
        isItalic,
        file: {
          name: file.name,
          type: file.type,
          url,
          isImage
        }
      });
    });

    if (newParagraphs.length > 0) {
      if (inputDirection === 'bottom') {
        setParagraphs(prev => [...prev, ...newParagraphs]);
      } else {
        setParagraphs(prev => [...newParagraphs, ...prev]);
      }
    }
  };

  const handleClearAll = (target: 'builder' | 'standard' | 'special') => {
    if (target === 'builder') setParagraphs([]);
    if (target === 'standard') setCommittedStandard([]);
    if (target === 'special') setCommittedSpecial([]);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    const files: File[] = [];

    for (let i = 0; i < items.length; i++) {
      if (items[i].kind === 'file') {
        const file = items[i].getAsFile();
        if (file) files.push(file);
      }
    }

    if (files.length > 0) {
      processFiles(files, e.ctrlKey || e.metaKey);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files, e.ctrlKey || e.metaKey);
    }
  };

  const handleCopyAll = (target: 'standard' | 'special') => {
    const list = target === 'standard' ? committedStandard : committedSpecial;
    const text = list.map(p => {
      let line = p.text;
      if (p.file) {
        const fileInfo = `[${p.file.isImage ? 'IMAGE' : 'FILE'}: ${p.file.name}]`;
        line = line ? `${fileInfo} ${line}` : fileInfo;
      }
      return line;
    }).join('\n');
    navigator.clipboard.writeText(text);
    setCopiedIndex(-2);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const submitCurrentInput = (isSpecialFlag: boolean) => {
    if (currentInput.trim() !== '') {
      const newP: Paragraph = {
        text: currentInput.trim(),
        isSpecial: isSpecialFlag,
        fontSize,
        fontFamily,
        isBold,
        isItalic
      };
      if (inputDirection === 'bottom') {
        setParagraphs(prev => [...prev, newP]);
      } else {
        setParagraphs(prev => [newP, ...prev]);
      }
      setCurrentInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      if (tabCreatesIndent) {
        e.preventDefault();
        const target = e.currentTarget;
        const start = target.selectionStart;
        const end = target.selectionEnd;
        const value = currentInput;
        const tabChar = '\t';
        const newValue = value.substring(0, start) + tabChar + value.substring(end);
        setCurrentInput(newValue);
        requestAnimationFrame(() => {
          target.selectionStart = target.selectionEnd = start + tabChar.length;
        });
      }
      return;
    }

    if (enterCreatesLineBreak) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        submitCurrentInput(true);
      }
    } else {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submitCurrentInput(e.ctrlKey || e.metaKey);
      }
    }
  };

  const startEditing = (index: number) => {
    setEditingIndex(index);
    setEditingText(paragraphs[index].text);
  };

  const saveEdit = () => {
    if (editingIndex !== null) {
      const newParagraphs = [...paragraphs];
      if (editingText.trim() === "") {
        newParagraphs.splice(editingIndex, 1);
      } else {
        newParagraphs[editingIndex] = { ...newParagraphs[editingIndex], text: editingText.trim() };
      }
      setParagraphs(newParagraphs);
      setEditingIndex(null);
      setEditingText("");
    }
  };

  const allPagesStandard = useMemo(() => pages.flatMap((page) => page.committedStandard), [pages]);
  const allPagesSpecial = useMemo(() => pages.flatMap((page) => page.committedSpecial), [pages]);
  const totalStagedAcrossPages = useMemo(
    () => pages.reduce((sum, page) => sum + page.stagedParagraphs.length, 0),
    [pages],
  );
  const hasCommittedText = allPagesStandard.length > 0 || allPagesSpecial.length > 0;
  const hasInlineStagingComponent = useMemo(
    () => activeForm.canvasItems.some((item) => item.type === 'staging-list'),
    [activeForm.canvasItems],
  );

  const selectedCanvasItem = useMemo(
    () => activeForm.canvasItems.find((item) => item.id === selectedCanvasItemId) || null,
    [activeForm.canvasItems, selectedCanvasItemId],
  );

  const persistActiveTemplatePatch = useCallback(
    (patch: Partial<RebellionFormTemplate>) => {
      const updated: RebellionFormTemplate = { ...activeForm, ...patch };
      if (BUILTIN_FORM_TEMPLATES.some((tpl) => tpl.id === updated.id)) {
        setTemplateOverrides((prev) => {
          const next = { ...prev, [updated.id]: updated };
          saveTemplateOverrides(next);
          return next;
        });
      } else {
        setCustomForms((prev) => {
          const exists = prev.some((item) => item.id === updated.id);
          const next = exists
            ? prev.map((item) => (item.id === updated.id ? updated : item))
            : [...prev, { ...updated, isCustom: true }];
          saveCustomFormTemplates(next);
          return next;
        });
      }
    },
    [activeForm],
  );

  const handleSelectForm = useCallback((nextFormId: string) => {
    const nextTemplate = allForms.find((form) => form.id === nextFormId) || allForms[0];
    setActiveFormId(nextTemplate.id);
    saveSelectedFormId(nextTemplate.id);
    setSelectedCanvasItemId(null);
    setFontFamily(nextTemplate.defaultFontFamily);
    setFontSize(nextTemplate.defaultFontSize);
    setSpacing(nextTemplate.defaultSpacing);

    setTitles((prev) => {
      if (prev.length <= 1 && isDefaultFormTitle(prev[0] || '', allForms)) {
        return [nextTemplate.defaultSheetTitle];
      }
      return prev;
    });
  }, [allForms]);

  const handleAddPresetToCanvas = useCallback(
    (preset: PalettePreset, dropCol?: number, dropRow?: number) => {
      const pos =
        typeof dropCol === 'number' && typeof dropRow === 'number'
          ? {
              col: Math.max(1, Math.min(13 - preset.colSpan, dropCol)),
              row: Math.max(1, dropRow),
            }
          : findNextOpenGridPosition(activeForm.canvasItems, preset.colSpan, preset.rowSpan);

      const newItem: CanvasItemConfig = {
        id: `${preset.type}-${Date.now().toString(36).slice(-5)}`,
        type: preset.type,
        label: preset.defaultLabel,
        col: pos.col,
        row: pos.row,
        colSpan: preset.colSpan,
        rowSpan: preset.rowSpan,
        framed: preset.framed !== false,
        accent: preset.accent,
        commitMode: preset.type === 'commit-action' ? 'both' : undefined,
        options: preset.type === 'select-input' ? ['Option A', 'Option B', 'Option C'] : undefined,
      };
      persistActiveTemplatePatch({
        canvasItems: [...activeForm.canvasItems, newItem],
      });
      setSelectedCanvasItemId(newItem.id);
    },
    [activeForm.canvasItems, persistActiveTemplatePatch],
  );

  const handleDropNewCanvasItem = useCallback(
    (type: CanvasItemType, col: number, row: number) => {
      const preset = CANVAS_PALETTE_PRESETS.find((p) => p.type === type);
      if (!preset) return;
      handleAddPresetToCanvas(preset, col, row);
    },
    [handleAddPresetToCanvas],
  );

  const handleUpdateCanvasItem = useCallback(
    (id: string, patch: Partial<CanvasItemConfig>) => {
      persistActiveTemplatePatch({
        canvasItems: activeForm.canvasItems.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      });
    },
    [activeForm.canvasItems, persistActiveTemplatePatch],
  );

  const handleDuplicateCanvasItem = useCallback(
    (id: string) => {
      const source = activeForm.canvasItems.find((item) => item.id === id);
      if (!source) return;
      const pos = findNextOpenGridPosition(activeForm.canvasItems, source.colSpan, source.rowSpan);
      const copy: CanvasItemConfig = {
        ...source,
        id: `${source.type}-${Date.now().toString(36).slice(-5)}`,
        label: `${source.label} Copy`,
        col: pos.col,
        row: pos.row,
      };
      persistActiveTemplatePatch({
        canvasItems: [...activeForm.canvasItems, copy],
      });
      setSelectedCanvasItemId(copy.id);
    },
    [activeForm.canvasItems, persistActiveTemplatePatch],
  );

  const handleDeleteCanvasItem = useCallback(
    (id: string) => {
      persistActiveTemplatePatch({
        canvasItems: activeForm.canvasItems.filter((item) => item.id !== id),
      });
      if (selectedCanvasItemId === id) {
        setSelectedCanvasItemId(null);
      }
    },
    [activeForm.canvasItems, persistActiveTemplatePatch, selectedCanvasItemId],
  );

  const handleCreateBlankTemplate = () => {
    const newId = `custom-${Date.now().toString(36)}`;
    const blank: RebellionFormTemplate = {
      id: newId,
      name: `Custom Form ${customForms.length + 1}`,
      purpose: 'Custom blank template ready for your layout.',
      defaultSheetTitle: `Custom Form ${customForms.length + 1}`,
      primaryStreamLabel: 'Standard Notes',
      secondaryStreamLabel: 'Highlighted Notes',
      inputPlaceholder: 'Write a worksheet block...',
      defaultFontFamily: 'sans',
      defaultFontSize: 'small',
      defaultSpacing: 'short',
      defaultSplitRatio: 50,
      fields: [
        { id: 'category', label: 'Sheet Category', type: 'text', placeholder: 'Overall purpose' },
        { id: 'tags', label: 'Tags', type: 'tags', placeholder: 'tags' },
      ],
      canvasItems: [],
      isCustom: true,
    };
    setCustomForms((prev) => {
      const next = [...prev, blank];
      saveCustomFormTemplates(next);
      return next;
    });
    setActiveFormId(blank.id);
    saveSelectedFormId(blank.id);
    setSelectedCanvasItemId(null);
    setIsTemplateEditOpen(true);
    setViewMode('editor');
  };

  const handleDuplicateTemplateById = (formId: string) => {
    const source = allForms.find((f) => f.id === formId) || activeForm;
    const copyId = `custom-${Date.now().toString(36)}`;
    const copy: RebellionFormTemplate = {
      ...source,
      id: copyId,
      name: `${source.name} (Copy)`,
      defaultSheetTitle: `${source.defaultSheetTitle} (Copy)`,
      isCustom: true,
      fields: source.fields.map((f) => ({ ...f, options: f.options ? [...f.options] : undefined })),
      canvasItems: source.canvasItems.map((item) => ({ ...item, options: item.options ? [...item.options] : undefined })),
    };
    setCustomForms((prev) => {
      const next = [...prev, copy];
      saveCustomFormTemplates(next);
      return next;
    });
    setActiveFormId(copy.id);
    saveSelectedFormId(copy.id);
    setSelectedCanvasItemId(null);
  };

  const handleDuplicateActiveTemplate = () => {
    handleDuplicateTemplateById(activeForm.id);
  };

  const handleResetBuiltinTemplateById = (formId: string) => {
    const target = allForms.find((f) => f.id === formId) || activeForm;
    setTemplateOverrides((prev) => {
      const next = { ...prev };
      delete next[formId];
      saveTemplateOverrides(next);
      return next;
    });
    setSelectedCanvasItemId(null);
    setExchangeNotice({ type: 'success', text: `Reset "${target.name}" to built-in layout.` });
  };

  const handleResetBuiltinTemplate = () => {
    handleResetBuiltinTemplateById(activeForm.id);
  };

  const handleSaveWorksheet = (saveAsNew = false) => {
    const targetId = !saveAsNew && activeSaveId ? activeSaveId : `save-${Date.now().toString(36)}`;
    const snapshot: SavedWorksheet = {
      id: targetId,
      titles: [...titles],
      formId: activeForm.id,
      formName: activeForm.name,
      fieldValues: { ...fieldValues },
      pages: pages.map((page) => ({
        ...page,
        canvasValues: { ...page.canvasValues },
        stagedParagraphs: [...page.stagedParagraphs],
        committedStandard: [...page.committedStandard],
        committedSpecial: [...page.committedSpecial],
      })),
      activePageId: activePage.id,
      updatedAt: new Date().toISOString(),
    };

    setSavedWorksheets((prev) => {
      const filtered = prev.filter((item) => item.id !== targetId);
      const next = [snapshot, ...filtered];
      saveSavedWorksheets(next);
      return next;
    });
    setActiveSaveId(targetId);
    setExchangeNotice({
      type: 'success',
      text: saveAsNew ? `Saved new copy "${titles[0] || 'Untitled'}".` : `Saved "${titles[0] || 'Untitled'}".`,
    });
  };

  const handleLoadSavedWorksheet = (saveId: string, targetView: 'editor' | 'sheet' = 'editor') => {
    const target = savedWorksheets.find((s) => s.id === saveId);
    if (!target) return;

    if (allForms.some((f) => f.id === target.formId)) {
      handleSelectForm(target.formId);
    }
    setTitles(target.titles.length > 0 ? [...target.titles] : [activeForm.defaultSheetTitle]);
    setFieldValues({ ...target.fieldValues });
    if (target.pages.length > 0) {
      const clonedPages = target.pages.map((page) => ({
        ...page,
        canvasValues: { ...page.canvasValues },
        stagedParagraphs: [...page.stagedParagraphs],
        committedStandard: [...page.committedStandard],
        committedSpecial: [...page.committedSpecial],
      }));
      setPages(clonedPages);
      setActivePageId(target.activePageId || clonedPages[0].id);
    }
    setActiveSaveId(target.id);
    setIsTemplateEditOpen(false);
    setViewMode(targetView);
  };

  const handleDeleteSavedWorksheet = (saveId: string) => {
    setSavedWorksheets((prev) => {
      const next = prev.filter((item) => item.id !== saveId);
      saveSavedWorksheets(next);
      return next;
    });
    if (activeSaveId === saveId) {
      setActiveSaveId(null);
    }
  };

  const handleOpenFormInEditor = (formId: string, openTemplateEditor = false) => {
    if (activeSaveId !== null || formId !== activeForm.id) {
      const freshPageId = `page-${Date.now().toString(36)}-1`;
      setPages([
        {
          id: freshPageId,
          name: 'Page 1',
          canvasValues: {},
          stagedParagraphs: [],
          committedStandard: [],
          committedSpecial: [],
        },
      ]);
      setActivePageId(freshPageId);
      setFieldValues({});
      const nextTpl = allForms.find((f) => f.id === formId);
      if (nextTpl) {
        setTitles([nextTpl.defaultSheetTitle]);
      }
    }
    handleSelectForm(formId);
    setActiveSaveId(null);
    setIsTemplateEditOpen(Boolean(openTemplateEditor && permissions.canManageForms));
    setViewMode('editor');
  };

  const handleDeleteCustomForm = (formId: string) => {
    setCustomForms((prev) => {
      const next = prev.filter((item) => item.id !== formId);
      saveCustomFormTemplates(next);
      return next;
    });
    setSelectedCanvasItemId(null);
    if (activeFormId === formId) {
      const fallback = BUILTIN_FORM_TEMPLATES[0];
      setActiveFormId(fallback.id);
      saveSelectedFormId(fallback.id);
    }
  };

  const handleAddPage = () => {
    const nextNumber = pages.length + 1;
    const newPage: WorksheetPage = {
      id: `page-${Date.now().toString(36)}-${nextNumber}`,
      name: `Page ${nextNumber}`,
      canvasValues: {},
      stagedParagraphs: [],
      committedStandard: [],
      committedSpecial: [],
    };
    setPages((prev) => [...prev, newPage]);
    setActivePageId(newPage.id);
  };

  const handleDeletePage = (pageId: string) => {
    if (pages.length <= 1) return;
    const idx = pages.findIndex((p) => p.id === pageId);
    const nextPages = pages.filter((p) => p.id !== pageId);
    setPages(nextPages);
    if (activePageId === pageId) {
      const fallback = nextPages[Math.max(0, idx - 1)] || nextPages[0];
      setActivePageId(fallback.id);
    }
  };

  const savePageRename = () => {
    if (!editingPageId) return;
    const trimmed = editingPageName.trim();
    if (trimmed) {
      setPages((prev) => prev.map((p) => (p.id === editingPageId ? { ...p, name: trimmed } : p)));
    }
    setEditingPageId(null);
    setEditingPageName('');
  };

  const handleSendPageToStaging = () => {
    const fieldTypes = new Set<CanvasItemType>([
      'text-input',
      'textarea-input',
      'number-input',
      'date-input',
      'select-input',
      'checkbox-input',
      'tags-input',
    ]);

    const orderedInputs = [...activeForm.canvasItems]
      .filter((item) => fieldTypes.has(item.type))
      .sort((a, b) => (a.row !== b.row ? a.row - b.row : a.col - b.col));

    const newStaged: Paragraph[] = [];

    orderedInputs.forEach((item) => {
      const rawVal = activePage.canvasValues[item.id] ?? item.defaultValue ?? '';
      if (item.type === 'checkbox-input') {
        if (rawVal === true) {
          newStaged.push({
            text: `${item.label}: Checked`,
            isSpecial: Boolean(item.sendAsSpecial || item.accent),
            fontSize: item.fontSize || fontSize,
            fontFamily: item.fontFamily || fontFamily,
            isBold,
            isItalic,
          });
        }
        return;
      }

      const strVal = typeof rawVal === 'string' ? rawVal.trim() : '';
      if (!strVal) return;

      const text = item.type === 'textarea-input' || strVal.includes('\n')
        ? `${item.label}:\n${strVal}`
        : `${item.label}: ${strVal}`;

      newStaged.push({
        text,
        isSpecial: Boolean(item.sendAsSpecial || item.accent),
        fontSize: item.fontSize || fontSize,
        fontFamily: item.fontFamily || fontFamily,
        isBold,
        isItalic,
      });
    });

    if (currentInput.trim()) {
      newStaged.push({
        text: currentInput.trim(),
        isSpecial: false,
        fontSize,
        fontFamily,
        isBold,
        isItalic,
      });
      setCurrentInput('');
    }

    if (newStaged.length === 0) {
      setExchangeNotice({
        type: 'error',
        text: `Fill at least one field or note on ${activePage.name} before sending to Staging.`,
      });
      return;
    }

    setParagraphs((prev) =>
      inputDirection === 'bottom' ? [...prev, ...newStaged] : [...newStaged, ...prev],
    );
    if (!hasInlineStagingComponent) {
      setShowStagingTray(true);
    }
    setExchangeNotice({
      type: 'success',
      text: `Sent ${newStaged.length} item(s) from ${activePage.name} to Staging.`,
    });
  };

  const handleCommit = (mode: 'both' | 'standard' | 'special' = 'both') => {
    if (paragraphs.length === 0) return;
    if (mode === 'standard') {
      setCommittedStandard((prev) => [...prev, ...paragraphs.map((p) => ({ ...p, isSpecial: false }))]);
    } else if (mode === 'special') {
      setCommittedSpecial((prev) => [...prev, ...paragraphs.map((p) => ({ ...p, isSpecial: true }))]);
    } else {
      const standard = paragraphs.filter((p) => !p.isSpecial);
      const special = paragraphs.filter((p) => p.isSpecial);
      setCommittedStandard((prev) => [...prev, ...standard]);
      setCommittedSpecial((prev) => [...prev, ...special]);
    }
    setParagraphs([]);
  };

  const handleExport = (format: 'json' | 'csv' | 'md') => {
    if (!permissions.canImportExport) {
      setExchangeNotice({ type: 'error', text: 'Your account role does not allow exporting.' });
      return;
    }

    const formats = {
      json: { ext: 'rebellion.json', mime: 'application/json', label: 'JSON', serialize: serializeRebellionJson },
      csv: { ext: 'csv', mime: 'text/csv;charset=utf-8', label: 'CSV', serialize: serializeRebellionCsv },
      md: { ext: 'md', mime: 'text/markdown;charset=utf-8', label: 'Markdown', serialize: serializeRebellionMarkdown },
    } as const;

    const cfg = formats[format];
    const slug = (titles[0] || activeForm.defaultSheetTitle || 'rebellion-notes')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'rebellion-notes';

    const output = cfg.serialize(titles, allPagesStandard, allPagesSpecial, {
      formId: activeForm.id,
      formName: activeForm.name,
      fieldValues,
    });
    downloadTextFile(`${slug}.${cfg.ext}`, output, cfg.mime);
    setExchangeNotice({
      type: 'success',
      text: `Exported ${allPagesStandard.length + allPagesSpecial.length} committed block(s) across ${pages.length} page(s) as ${cfg.label}.`,
    });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!permissions.canImportExport) {
      setExchangeNotice({ type: 'error', text: 'Your account role does not allow importing.' });
      return;
    }

    try {
      const rawText = await file.text();
      const lowerName = file.name.toLowerCase();
      let parsed;

      if (lowerName.endsWith('.json') || rawText.trimStart().startsWith('{')) {
        parsed = parseRebellionJsonImport(rawText);
      } else if (lowerName.endsWith('.csv')) {
        parsed = parseRebellionCsvImport(rawText);
      } else {
        parsed = parseRebellionMarkdownImport(rawText);
      }

      if (
        parsed.titles.length === 0 &&
        parsed.committedStandard.length === 0 &&
        parsed.committedSpecial.length === 0 &&
        Object.keys(parsed.fieldValues).length === 0
      ) {
        throw new Error('No importable titles, fields, or blocks were found in that file.');
      }

      if (parsed.formId && allForms.some((f) => f.id === parsed.formId)) {
        handleSelectForm(parsed.formId);
      }
      if (Object.keys(parsed.fieldValues).length > 0) {
        setFieldValues((prev) => ({ ...prev, ...parsed.fieldValues }));
      }
      if (parsed.titles.length > 0 && !hasCommittedText) {
        setTitles(parsed.titles);
      }
      if (parsed.committedStandard.length > 0) {
        setCommittedStandard((prev) => [...prev, ...parsed.committedStandard]);
      }
      if (parsed.committedSpecial.length > 0) {
        setCommittedSpecial((prev) => [...prev, ...parsed.committedSpecial]);
      }

      setExchangeNotice({
        type: 'success',
        text: `Imported ${parsed.committedStandard.length} standard, ${parsed.committedSpecial.length} highlighted block(s) into ${activePage.name} from ${file.name}.`,
      });
    } catch (err) {
      setExchangeNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to parse imported file.',
      });
    }
  };

  const spacingClass = {
    short: 'gap-0',
    medium: 'gap-1.5',
    wide: 'gap-3'
  }[spacing];

  const leadingClass = {
    short: 'leading-[1.15]',
    medium: 'leading-[1.5]',
    wide: 'leading-[2.0]'
  }[spacing];

  const itemPaddingClass = {
    short: 'py-0.5 px-2',
    medium: 'py-1 px-2',
    wide: 'py-2 px-2'
  }[spacing];

  const getSizeClass = (s: FontSize) => ({
    small: 'text-sm',
    medium: 'text-base',
    large: 'text-lg',
    xlarge: 'text-xl'
  }[s]);

  const getFontClass = (f: FontFamily) => ({
    serif: 'font-serif',
    sans: 'font-sans',
    mono: 'font-mono',
    system: 'font-[system-ui]'
  }[f]);

  const getStyleClasses = (b: boolean, i: boolean) => `${b ? 'font-bold' : ''} ${i ? 'italic' : ''}`;

  const renderParagraph = (p: Paragraph, index: number, listType: 'builder' | 'standard' | 'special') => {
    const pSize = getSizeClass(p.fontSize);
    const pFont = getFontClass(p.fontFamily);
    const pStyle = getStyleClasses(p.isBold, p.isItalic);

    const isEditing = listType === 'builder'
      ? editingIndex === index
      : (editingCommitted?.type === listType && editingCommitted?.index === index);

    const activeText = isEditing
      ? (listType === 'builder' ? editingText : editingCommittedText)
      : p.text;

    const handleTextChange = (val: string) => {
      if (listType === 'builder') {
        setEditingText(val);
      } else {
        setEditingCommittedText(val);
      }
    };

    const handleSave = () => {
      if (listType === 'builder') {
        saveEdit();
      } else {
        if (editingCommitted) {
          const list = editingCommitted.type === 'standard' ? committedStandard : committedSpecial;
          const setList = editingCommitted.type === 'standard' ? setCommittedStandard : setCommittedSpecial;
          const next = [...list];
          if (editingCommittedText.trim() === "") {
            next.splice(editingCommitted.index, 1);
          } else {
            next[editingCommitted.index] = { ...next[editingCommitted.index], text: editingCommittedText.trim() };
          }
          setList(next);
          setEditingCommitted(null);
          setEditingCommittedText("");
        }
      }
    };

    const handleStartEdit = () => {
      if (listType === 'builder') {
        startEditing(index);
      } else {
        setEditingCommitted({ type: listType, index });
        setEditingCommittedText(p.text);
      }
    };

    return (
      <div
        key={index}
        className={`group relative flex items-start ${itemPaddingClass} -mx-2 transition-colors min-w-0 hover:bg-[var(--peri-surface-hover)]`}
        style={p.isSpecial ? { backgroundColor: 'var(--highlight-bg)' } : undefined}
      >
        {isEditing ? (
          <textarea
            value={activeText}
            onChange={(e) => handleTextChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Tab' && tabCreatesIndent) {
                e.preventDefault();
                const target = e.currentTarget;
                const start = target.selectionStart;
                const end = target.selectionEnd;
                const val = activeText;
                const tabChar = '\t';
                const nextVal = val.substring(0, start) + tabChar + val.substring(end);
                handleTextChange(nextVal);
                requestAnimationFrame(() => {
                  target.selectionStart = target.selectionEnd = start + tabChar.length;
                });
                return;
              }
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSave();
              }
            }}
            onBlur={handleSave}
            autoFocus
            className={`w-full bg-transparent border-b border-[var(--peri-border-hover)] outline-none resize-none focus:border-[var(--peri-accent)] transition-colors ${leadingClass} break-words min-w-0 ${pSize} ${pFont} ${pStyle}`}
            style={{ color: p.isSpecial ? 'var(--highlight-text)' : 'var(--peri-text)' }}
            rows={Math.max(1, activeText.split('\n').length)}
          />
        ) : (
          <>
            <div
              className={`border-l pl-3.5 flex-grow min-w-0 whitespace-pre-wrap break-words ${leadingClass} ${pSize} ${pFont} ${pStyle}`}
              style={{
                borderColor: p.isSpecial ? 'var(--highlight-border)' : 'var(--peri-border)',
                color: p.isSpecial ? 'var(--highlight-text)' : 'var(--peri-text)',
              }}
            >
              {p.file ? (
                <div className="flex flex-col gap-2 py-1">
                  {p.file.isImage ? (
                    <div className="max-w-xs overflow-hidden border border-[var(--peri-border)]">
                      <img src={p.file.url} alt={p.file.name} className="w-full h-auto block" />
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 peri-surface-header p-3 max-w-sm">
                      <FileText className="w-5 h-5 text-[var(--peri-text-muted)]" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate text-[var(--peri-text)]">{p.file.name}</p>
                        <p className="text-[10px] text-[var(--peri-text-muted)] uppercase tracking-widest leading-none mt-1">
                          {p.file.type.split('/')[1] || 'FILE'}
                        </p>
                      </div>
                    </div>
                  )}
                  {p.text && <span className="mt-1">{p.text}</span>}
                </div>
              ) : (
                p.text
              )}
            </div>
            <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-3 self-start mt-1">
              <button
                type="button"
                onClick={() => handleCopy(p.text || (p.file?.name ?? ""), index)}
                className="p-1 text-[var(--peri-text-muted)] hover:text-[var(--peri-text)] cursor-pointer"
                title="Copy text"
              >
                {copiedIndex === index ? <Check className="w-3.5 h-3.5 text-[var(--peri-success)]" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              {!p.file && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="p-1 text-[var(--peri-text-muted)] hover:text-[var(--peri-text)] ml-0.5 cursor-pointer"
                  title="Edit paragraph"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (listType === 'builder') {
                    const next = [...paragraphs];
                    next.splice(index, 1);
                    setParagraphs(next);
                  } else {
                    const list = listType === 'standard' ? committedStandard : committedSpecial;
                    const setList = listType === 'standard' ? setCommittedStandard : setCommittedSpecial;
                    const next = [...list];
                    next.splice(index, 1);
                    setList(next);
                  }
                }}
                className="p-1 text-[var(--peri-text-muted)] hover:text-[var(--peri-danger)] ml-0.5 transition-colors cursor-pointer"
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  const renderWorkspaceComponent = (item: CanvasItemConfig) => {
    switch (item.type) {
      case 'text-styling':
        return (
          <div className="peri-toolbar h-full content-start">
            <div className="peri-control-group">
              {(['short', 'medium', 'wide'] as const).map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => setSpacing(s)}
                  className={`peri-pill-btn ${spacing === s ? 'is-active' : ''}`}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
            <div className="peri-control-group">
              {(['small', 'medium', 'large', 'xlarge'] as const).map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => setFontSize(s)}
                  className={`peri-pill-btn ${fontSize === s ? 'is-active' : ''}`}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
            <div className="peri-control-group">
              {(['serif', 'sans', 'mono', 'system'] as const).map((f) => (
                <button
                  type="button"
                  key={f}
                  onClick={() => setFontFamily(f)}
                  className={`peri-pill-btn ${fontFamily === f ? 'is-active' : ''}`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
            <div className="peri-control-group">
              <button
                type="button"
                onClick={() => setIsBold(!isBold)}
                className={`peri-pill-btn font-bold ${isBold ? 'is-active' : ''}`}
              >
                Bold
              </button>
              <button
                type="button"
                onClick={() => setIsItalic(!isItalic)}
                className={`peri-pill-btn italic ${isItalic ? 'is-active' : ''}`}
              >
                Italic
              </button>
            </div>
            <div className="peri-control-group">
              <button
                type="button"
                onClick={() => setInputDirection('bottom')}
                className={`peri-pill-btn ${inputDirection === 'bottom' ? 'is-active' : ''}`}
                title="Add to bottom"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setInputDirection('top')}
                className={`peri-pill-btn ${inputDirection === 'top' ? 'is-active' : ''}`}
                title="Add to top"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="peri-control-group" title="Enter key behavior">
              <button
                type="button"
                onClick={() => setEnterCreatesLineBreak(false)}
                className={`peri-pill-btn ${!enterCreatesLineBreak ? 'is-active' : ''}`}
              >
                <CornerDownLeft className="w-3 h-3" />
                <span>Submit</span>
              </button>
              <button
                type="button"
                onClick={() => setEnterCreatesLineBreak(true)}
                className={`peri-pill-btn ${enterCreatesLineBreak ? 'is-active' : ''}`}
              >
                <CornerDownLeft className="w-3 h-3" />
                <span>Line Break</span>
              </button>
            </div>
            <div className="peri-control-group" title="Tab key behavior">
              <button
                type="button"
                onClick={() => setTabCreatesIndent(false)}
                className={`peri-pill-btn ${!tabCreatesIndent ? 'is-active' : ''}`}
              >
                <ArrowRightToLine className="w-3 h-3" />
                <span>Tab: Nav</span>
              </button>
              <button
                type="button"
                onClick={() => setTabCreatesIndent(true)}
                className={`peri-pill-btn ${tabCreatesIndent ? 'is-active' : ''}`}
              >
                <Indent className="w-3 h-3" />
                <span>Tab: Indent</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => handleClearAll('builder')}
              className="ml-auto peri-button peri-button--danger min-h-[24px] px-2 text-[11px]"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          </div>
        );

      case 'writer-input':
        return (
          <div
            className={`relative flex-1 flex flex-col min-h-0 ${
              isDragging ? 'ring-1 ring-[var(--peri-accent)]' : ''
            }`}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <textarea
              value={currentInput}
              onChange={(e) => setCurrentInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder={
                item.placeholder ||
                (enterCreatesLineBreak
                  ? `${activeForm.inputPlaceholder} Press Enter for line break, Ctrl/Cmd+Enter to submit.`
                  : `${activeForm.inputPlaceholder} Press Enter to submit.`)
              }
              className={`w-full flex-1 bg-transparent p-1.5 outline-none text-[var(--peri-text)] resize-none transition-colors ${leadingClass} break-words min-w-0 ${getSizeClass(item.fontSize || fontSize)} ${getFontClass(item.fontFamily || fontFamily)} ${getStyleClasses(isBold, isItalic)}`}
              rows={3}
            />
            {currentInput.trim() && (
              <div className="flex items-center justify-end gap-1.5 pt-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => submitCurrentInput(false)}
                  className="peri-button min-h-[24px] px-2.5 text-[10px]"
                >
                  <span>Stage</span>
                </button>
                <button
                  type="button"
                  onClick={() => submitCurrentInput(true)}
                  className="peri-button peri-button--primary min-h-[24px] px-2.5 text-[10px]"
                >
                  <span>Stage Special</span>
                </button>
              </div>
            )}
            {isDragging && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/50 backdrop-blur-sm">
                <div className="flex flex-col items-center text-[var(--peri-text)] space-y-2">
                  <Plus className="w-7 h-7" />
                  <p className="font-sans font-bold text-xs tracking-widest uppercase">Drop Files Here</p>
                </div>
              </div>
            )}
          </div>
        );

      case 'staging-list':
        return (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="flex items-center justify-between mb-1.5 shrink-0">
              <span className="text-[10px] font-sans font-bold text-[var(--peri-text-muted)] uppercase tracking-widest">
                {item.label || 'Staging Queue'} ({paragraphs.length})
              </span>
              {paragraphs.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleClearAll('builder')}
                  className="text-[10px] text-[var(--peri-danger)] opacity-75 hover:opacity-100 uppercase tracking-widest cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className={`flex-1 overflow-y-auto px-2 custom-scrollbar flex flex-col ${spacingClass}`}>
              {paragraphs.length === 0 ? (
                <div className="h-full min-h-[80px] flex items-center justify-center border border-dashed border-[var(--peri-border)] p-4">
                  <p className="text-[var(--peri-text-muted)] opacity-60 text-xs italic tracking-widest uppercase text-center m-0">
                    Staging queue is empty
                  </p>
                </div>
              ) : (
                paragraphs.map((p, index) => renderParagraph(p, index, 'builder'))
              )}
            </div>
          </div>
        );

      case 'commit-action': {
        const mode = item.commitMode || 'both';
        return (
          <div className="h-full flex items-center gap-2">
            {mode !== 'special' && (
              <button
                type="button"
                onClick={() => handleCommit(mode === 'standard' ? 'standard' : 'both')}
                disabled={paragraphs.length === 0}
                className="flex-1 peri-button py-2 tracking-widest"
                title="Commit staged blocks to committed streams"
              >
                COMMIT ({paragraphs.length})
              </button>
            )}
            {mode !== 'standard' && (
              <button
                type="button"
                onClick={() => handleCommit('special')}
                disabled={paragraphs.length === 0}
                className="flex-1 peri-button peri-button--primary py-2 tracking-widest"
                title="Commit all staged blocks directly into the highlighted/special stream"
              >
                SPECIAL COMMIT
              </button>
            )}
          </div>
        );
      }

      case 'committed-standard':
        return (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="flex items-center justify-between mb-2 shrink-0">
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-sans font-bold text-[var(--peri-text-muted)] uppercase tracking-widest">
                  {item.label || activeForm.primaryStreamLabel}
                </span>
                {committedStandard.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleCopyAll('standard')}
                    className="text-[10px] text-[var(--peri-text-muted)] hover:text-[var(--peri-text)] uppercase tracking-widest flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    {copiedIndex === -2 ? <Check className="w-2.5 h-2.5 text-[var(--peri-success)]" /> : <Copy className="w-2.5 h-2.5" />}
                    <span>Copy All</span>
                  </button>
                )}
              </div>
              {committedStandard.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleClearAll('standard')}
                  className="text-[10px] text-[var(--peri-danger)] opacity-75 hover:opacity-100 uppercase tracking-widest cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className={`flex-1 overflow-y-auto px-2 custom-scrollbar flex flex-col ${spacingClass}`}>
              {committedStandard.length === 0 ? (
                <div className="h-full min-h-[80px] flex items-center justify-center border border-dashed border-[var(--peri-border)] p-4">
                  <p className="text-[var(--peri-text-muted)] opacity-60 text-xs italic tracking-widest uppercase m-0">
                    No {activeForm.primaryStreamLabel.toLowerCase()}
                  </p>
                </div>
              ) : (
                committedStandard.map((p, i) => renderParagraph(p, i, 'standard'))
              )}
            </div>
          </div>
        );

      case 'committed-special':
        return (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="flex items-center justify-between mb-2 shrink-0">
              <div className="flex items-center gap-3">
                <span
                  className="text-[10px] font-sans font-bold uppercase tracking-widest"
                  style={{ color: 'var(--highlight-text)' }}
                >
                  {item.label || activeForm.secondaryStreamLabel}
                </span>
                {committedSpecial.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleCopyAll('special')}
                    className="text-[10px] uppercase tracking-widest flex items-center gap-1 transition-opacity opacity-75 hover:opacity-100 cursor-pointer"
                    style={{ color: 'var(--highlight-text)' }}
                  >
                    {copiedIndex === -2 ? <Check className="w-2.5 h-2.5 text-[var(--peri-success)]" /> : <Copy className="w-2.5 h-2.5" />}
                    <span>Copy All</span>
                  </button>
                )}
              </div>
              {committedSpecial.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleClearAll('special')}
                  className="text-[10px] text-[var(--peri-danger)] opacity-75 hover:opacity-100 uppercase tracking-widest cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className={`flex-1 overflow-y-auto px-2 custom-scrollbar flex flex-col ${spacingClass}`}>
              {committedSpecial.length === 0 ? (
                <div
                  className="h-full min-h-[80px] flex items-center justify-center border border-dashed p-4"
                  style={{ borderColor: 'var(--highlight-border)' }}
                >
                  <p
                    className="text-xs italic tracking-widest uppercase opacity-60 m-0"
                    style={{ color: 'var(--highlight-text)' }}
                  >
                    No {activeForm.secondaryStreamLabel.toLowerCase()}
                  </p>
                </div>
              ) : (
                committedSpecial.map((p, i) => renderParagraph(p, i, 'special'))
              )}
            </div>
          </div>
        );

      case 'send-to-staging-btn':
        return (
          <button
            type="button"
            onClick={handleSendPageToStaging}
            className="w-full h-full peri-button peri-button--primary"
            title="Send active page field entries into Staging"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{item.label || 'Send Page to Staging'}</span>
          </button>
        );

      case 'db-sheet-btn':
        return (
          <button
            type="button"
            onClick={() => setViewMode('sheet')}
            disabled={!hasCommittedText}
            className={`w-full h-full peri-button ${hasCommittedText ? 'peri-button--primary' : ''}`}
            title={hasCommittedText ? "Open Database Sheet Printout" : "Commit text blocks first to send to sheet"}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{item.label || 'Send to DB Sheet'}</span>
            {hasCommittedText && (
              <span className="text-[10px] font-mono opacity-80">
                ({allPagesStandard.length + allPagesSpecial.length})
              </span>
            )}
          </button>
        );

      default:
        return null;
    }
  };

  if (holdInitialShellForAuth) {
    return (
      <div
        className="peri-shell"
        aria-label="Checking Rebellion account access"
      />
    );
  }

  return (
    <div className="peri-shell">
      {/* 1. Clionidae Peri/Auth 36px Fixed Top Banner */}
      <header className="page-banner page-banner--top no-print">
        <div className="page-banner__inner shell-frame">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => {
                if (!showAuthGate) {
                  setIsTemplateEditOpen(false);
                  setViewMode('home');
                }
              }}
              className="page-banner__brand"
            >
              Rebellion
            </button>

            {!showAuthGate && (
              <nav className="page-banner__nav" aria-label="Rebellion workspace navigation">
                <button
                  type="button"
                  onClick={() => {
                    setIsTemplateEditOpen(false);
                    setViewMode('forms');
                  }}
                  className={`page-banner__button ${viewMode === 'forms' ? 'active' : ''}`}
                  title="Browse available form templates and previous saves"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Forms</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('editor')}
                  className={`page-banner__button ${viewMode === 'editor' ? 'active' : ''}`}
                >
                  Editor
                </button>
                <button
                  type="button"
                  onClick={() => hasCommittedText && setViewMode('sheet')}
                  disabled={!hasCommittedText}
                  className={`page-banner__button ${viewMode === 'sheet' ? 'active' : ''} ${!hasCommittedText ? 'opacity-40 cursor-not-allowed' : ''}`}
                  title={hasCommittedText ? "Open Database Sheet & Formatter" : "Commit text blocks first"}
                >
                  <span>DB Sheet</span>
                  {hasCommittedText && (
                    <span className="text-[11px] font-mono opacity-75">
                      ({allPagesStandard.length + allPagesSpecial.length})
                    </span>
                  )}
                </button>
              </nav>
            )}
          </div>

          <div className="page-banner__nav">
            <button
              type="button"
              onClick={() => setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              className="page-banner__button"
              title={`Switch to ${themeMode === 'dark' ? 'light' : 'dark'} theme`}
            >
              {themeMode === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{themeMode === 'dark' ? 'Light' : 'Dark'}</span>
            </button>

            {activeUser ? (
              <>
                <a
                  href={accountLink || 'https://jeffersonwm.com/account/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="page-banner__link"
                >
                  {activeUser.displayName || activeUser.username}
                </a>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="page-banner__button"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => openCentralAuth('login', true)}
                className="page-banner__button"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 2. Side Gutters (Exact 36px Peri/Auth Margin Borders) */}
      <div className="shell-gutters no-print" aria-hidden="true">
        <div className="shell-gutter shell-gutter--left" />
        <div className="shell-gutter shell-gutter--right" />
      </div>

      {/* 3. Main Workspace / Auth Gate */}
      {showAuthGate ? (
        <main className="shell-frame flex-1 flex items-center justify-center p-6">
          <div className="peri-card max-w-md w-full flex flex-col gap-4">
            <div className="flex items-center gap-2.5 border-b border-[var(--peri-border)] pb-3">
              <Lock className="w-4 h-4 text-[var(--peri-accent)] shrink-0" />
              <h1 className="font-sans text-lg font-bold uppercase tracking-tight text-[var(--peri-text)] m-0">
                Private Workspace
              </h1>
            </div>

            {authError ? (
              <p className="font-sans text-sm text-[var(--peri-danger)] m-0 leading-relaxed">
                {authError}
              </p>
            ) : activeUser && !hasRebellionAccess ? (
              <p className="font-sans text-sm text-[var(--peri-text-muted)] m-0 leading-relaxed">
                Signed in as <strong className="text-[var(--peri-text)]">{activeUser.username}</strong>, but this account does not have Rebellion access granted in Central Auth yet.
              </p>
            ) : (
              <p className="font-sans text-sm text-[var(--peri-text-muted)] m-0 leading-relaxed">
                Visitors do not have access to Rebellion. Sign in with an approved JeffersonWM Owner, Admin, or User account with Rebellion access to continue.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {!activeUser ? (
                <button
                  type="button"
                  onClick={() => openCentralAuth('login', true)}
                  className="peri-button peri-button--primary"
                >
                  Open Auth
                </button>
              ) : (
                <>
                  <a
                    href="https://jeffersonwm.com/account/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="peri-button peri-button--primary"
                  >
                    Account
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="peri-button"
                  >
                    Sign Out
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => void loadAuthStatus()}
                className="peri-button"
              >
                Retry Status
              </button>
            </div>
          </div>
        </main>
      ) : viewMode === 'home' ? (
        <main className="shell-frame flex-1" aria-label="Rebellion home" />
      ) : viewMode === 'forms' ? (
        <FormsDirectoryView
          allForms={allForms}
          builtinIds={builtinIds}
          overriddenIds={overriddenIds}
          activeFormId={activeForm.id}
          savedWorksheets={savedWorksheets}
          activeSaveId={activeSaveId}
          canManageForms={permissions.canManageForms}
          onOpenFormInEditor={handleOpenFormInEditor}
          onCreateBlankTemplate={handleCreateBlankTemplate}
          onDuplicateTemplate={handleDuplicateTemplateById}
          onResetBuiltinTemplate={handleResetBuiltinTemplateById}
          onDeleteCustomForm={handleDeleteCustomForm}
          onLoadSave={handleLoadSavedWorksheet}
          onDeleteSave={handleDeleteSavedWorksheet}
        />
      ) : viewMode === 'sheet' ? (
        <DBSheetView
          titles={titles}
          committedStandard={allPagesStandard}
          committedSpecial={allPagesSpecial}
          activeForm={activeForm}
          fieldValues={fieldValues}
          onBack={() => setViewMode('editor')}
          spacing={spacing}
        />
      ) : (
        <main className="shell-frame flex-1 py-4 px-4 flex flex-col min-h-0 overflow-hidden">
          {/* Worksheet Title Row + Role-Gated Import/Export */}
          <div className="mb-2.5 flex flex-wrap items-start justify-between gap-3 shrink-0">
            <div className="flex flex-col gap-1.5 min-w-0 flex-1">
              {titles.map((title, index) => (
                <div key={index} className="flex items-center">
                  {editingTitleIndex === index ? (
                    <input
                      autoFocus
                      type="text"
                      value={editingTitleText}
                      onChange={(e) => setEditingTitleText(e.target.value)}
                      onBlur={saveTitleEdit}
                      onKeyDown={(e) => e.key === 'Enter' && saveTitleEdit()}
                      className="font-sans text-xl md:text-2xl font-bold text-[var(--peri-text)] bg-transparent outline-none border-b border-[var(--peri-border-hover)] focus:border-[var(--peri-accent)] w-full max-w-2xl"
                    />
                  ) : (
                    <div className="group flex items-center">
                      <h1
                        className="font-sans text-xl md:text-2xl font-bold text-[var(--peri-text)] cursor-pointer tracking-tight m-0"
                        onClick={() => {
                          setEditingTitleIndex(index);
                          setEditingTitleText(title);
                        }}
                      >
                        {title}
                      </h1>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTitleIndex(index);
                          setEditingTitleText(title);
                        }}
                        className="ml-2.5 p-1 text-[var(--peri-text-muted)] opacity-0 group-hover:opacity-100 transition-opacity hover:text-[var(--peri-text)] cursor-pointer"
                        title="Edit title"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {titles.length < 3 && (
                        <button
                          type="button"
                          onClick={() => {
                            setTitles([...titles, "New Title"]);
                            setEditingTitleIndex(titles.length);
                            setEditingTitleText("New Title");
                          }}
                          className="ml-1 p-1 text-[var(--peri-text-muted)] opacity-0 group-hover:opacity-100 transition-opacity hover:text-[var(--peri-text)] cursor-pointer"
                          title="Add another title"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
              {exchangeNotice && (
                <div
                  className={`text-xs font-sans flex items-center gap-2 ${
                    exchangeNotice.type === 'error' ? 'text-[var(--peri-danger)]' : 'text-[var(--peri-success)]'
                  }`}
                >
                  <span>{exchangeNotice.text}</span>
                  <button
                    type="button"
                    onClick={() => setExchangeNotice(null)}
                    className="text-[10px] uppercase tracking-wider text-[var(--peri-text-muted)] hover:text-[var(--peri-text)] cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 no-print shrink-0">
              <div className="peri-control-group">
                <button
                  type="button"
                  onClick={() => handleSaveWorksheet(false)}
                  className="peri-pill-btn is-accent flex items-center gap-1"
                  title="Save current worksheet to Previous Saves under Forms"
                >
                  <Save className="w-3 h-3" />
                  <span>{activeSaveId ? 'Save' : 'Save Sheet'}</span>
                </button>
                {activeSaveId && (
                  <button
                    type="button"
                    onClick={() => handleSaveWorksheet(true)}
                    className="peri-pill-btn flex items-center gap-1"
                    title="Save as a separate new entry in Previous Saves"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Save Copy</span>
                  </button>
                )}
              </div>

              {permissions.canImportExport && (
                <>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept=".json,.csv,.md,.txt"
                    className="hidden"
                    onChange={handleImportFile}
                  />
                  <div className="peri-control-group">
                    <button
                      type="button"
                      onClick={() => importInputRef.current?.click()}
                      className="peri-pill-btn flex items-center gap-1"
                      title="Import JSON, CSV, or Markdown into committed blocks"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Import</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport('json')}
                      disabled={!hasCommittedText}
                      className={`peri-pill-btn flex items-center gap-1 ${!hasCommittedText ? 'opacity-40 cursor-not-allowed' : ''}`}
                      title="Export committed blocks as JSON"
                    >
                      <Download className="w-3 h-3" />
                      <span>JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport('csv')}
                      disabled={!hasCommittedText}
                      className={`peri-pill-btn flex items-center gap-1 ${!hasCommittedText ? 'opacity-40 cursor-not-allowed' : ''}`}
                      title="Export committed blocks as CSV"
                    >
                      <Download className="w-3 h-3" />
                      <span>CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport('md')}
                      disabled={!hasCommittedText}
                      className={`peri-pill-btn flex items-center gap-1 ${!hasCommittedText ? 'opacity-40 cursor-not-allowed' : ''}`}
                      title="Export committed blocks as Markdown"
                    >
                      <Download className="w-3 h-3" />
                      <span>MD</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Worksheet Form Template Selector + Dynamic Header Fields */}
          <section className="worksheet-band mb-3 shrink-0 no-print" aria-label="Worksheet form template">
            <div className="worksheet-band__bar px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                <label
                  htmlFor="rebellion-form-select"
                  className="text-[10px] font-sans font-bold uppercase tracking-widest text-[var(--peri-text-muted)] shrink-0"
                >
                  Form Template
                </label>
                <select
                  id="rebellion-form-select"
                  value={activeForm.id}
                  onChange={(e) => handleSelectForm(e.target.value)}
                  className="peri-select min-w-[205px] font-semibold"
                  title="Switch form template to modify worksheet fields, layout, and streams"
                >
                  <optgroup label="Built-in Templates">
                    {BUILTIN_FORM_TEMPLATES.map((tpl) => {
                      const resolved = templateOverrides[tpl.id] || tpl;
                      return (
                        <option key={tpl.id} value={tpl.id}>
                          {resolved.name}
                        </option>
                      );
                    })}
                  </optgroup>
                  {customForms.length > 0 && (
                    <optgroup label="Custom Templates">
                      {customForms.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
                <span className="text-xs font-sans text-[var(--peri-text-muted)] truncate max-w-xl">
                  {activeForm.purpose}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeForm.fields.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowWorksheetFields((prev) => !prev)}
                    className="peri-pill-btn border border-[var(--peri-border)] bg-[var(--peri-surface)]"
                    title="Show or hide sheet metadata fields"
                  >
                    {showWorksheetFields ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    <span>Metadata ({activeForm.fields.length})</span>
                  </button>
                )}
                {permissions.canManageForms && (
                  <button
                    type="button"
                    onClick={() => setIsTemplateEditOpen((prev) => !prev)}
                    className={`peri-pill-btn border ${
                      isTemplateEditOpen
                        ? 'is-accent'
                        : 'border-[var(--peri-border)] bg-[var(--peri-surface)]'
                    }`}
                    title="Open Template Edit Panel on the upper right"
                  >
                    <Sliders className="w-3 h-3" />
                    <span>{isTemplateEditOpen ? 'Editing Template' : 'Edit Template'}</span>
                  </button>
                )}
              </div>
            </div>

            {showWorksheetFields && activeForm.fields.length > 0 && (
              <div className="worksheet-grid">
                {activeForm.fields.map((field) => {
                  const val = fieldValues[field.id] || '';
                  return (
                    <label key={field.id} className="worksheet-cell">
                      <span className="worksheet-cell__label">{field.label}</span>
                      {field.type === 'select' ? (
                        <select
                          className="peri-select w-full"
                          value={val}
                          onChange={(e) =>
                            setFieldValues((prev) => ({
                              ...prev,
                              [field.id]: e.target.value,
                            }))
                          }
                        >
                          <option value="">Select {field.label}...</option>
                          {(field.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={field.type === 'date' ? 'date' : 'text'}
                          className="peri-input w-full"
                          value={val}
                          placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}...`}
                          onChange={(e) =>
                            setFieldValues((prev) => ({
                              ...prev,
                              [field.id]: e.target.value,
                            }))
                          }
                        />
                      )}
                    </label>
                  );
                })}
              </div>
            )}
          </section>

          {/* Multi-Page Bar & Send to Staging Controls */}
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border border-[var(--peri-border)] bg-[var(--peri-surface-header)] px-2.5 py-1.5 shrink-0 no-print">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="text-[10px] font-sans font-bold uppercase tracking-widest text-[var(--peri-text-muted)] mr-1">
                Pages
              </span>
              {pages.map((page) => {
                const isActive = page.id === activePage.id;
                const isRenaming = editingPageId === page.id;
                return (
                  <div
                    key={page.id}
                    className={`inline-flex items-center border ${
                      isActive
                        ? 'border-[var(--peri-border-hover)] bg-[var(--peri-surface)]'
                        : 'border-[var(--peri-border)] bg-transparent'
                    }`}
                  >
                    {isRenaming ? (
                      <input
                        autoFocus
                        type="text"
                        value={editingPageName}
                        onChange={(e) => setEditingPageName(e.target.value)}
                        onBlur={savePageRename}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') savePageRename();
                          if (e.key === 'Escape') {
                            setEditingPageId(null);
                            setEditingPageName('');
                          }
                        }}
                        className="px-2 py-0.5 text-[11px] font-sans bg-transparent outline-none text-[var(--peri-text)] w-24"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActivePageId(page.id)}
                        onDoubleClick={() => {
                          setEditingPageId(page.id);
                          setEditingPageName(page.name);
                        }}
                        className={`px-2 py-0.5 text-[11px] font-sans font-semibold cursor-pointer ${
                          isActive ? 'text-[var(--peri-text)]' : 'text-[var(--peri-text-muted)] hover:text-[var(--peri-text)]'
                        }`}
                        title="Click to switch page, double-click to rename"
                      >
                        {page.name}
                      </button>
                    )}
                    {pages.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeletePage(page.id)}
                        className="pr-1.5 text-[var(--peri-text-muted)] hover:text-[var(--peri-danger)] cursor-pointer"
                        title="Remove page"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                onClick={handleAddPage}
                className="peri-pill-btn border border-[var(--peri-border)] bg-[var(--peri-surface)]"
                title="Add another page to this worksheet"
              >
                <Plus className="w-3 h-3" />
                <span>Add Page</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleSendPageToStaging}
                className="peri-button peri-button--primary min-h-[24px] px-2.5 text-[10px]"
                title="Send filled fields on the active page to Staging"
              >
                <Send className="w-3 h-3" />
                <span>Send to Staging</span>
              </button>
              <button
                type="button"
                onClick={() => setShowStagingTray((prev) => !prev)}
                className={`peri-pill-btn border ${
                  showStagingTray ? 'is-accent' : 'border-[var(--peri-border)] bg-[var(--peri-surface)]'
                }`}
                title="Inspect and commit items staged on this page"
              >
                <span>Staging ({paragraphs.length})</span>
                {totalStagedAcrossPages > paragraphs.length && (
                  <span className="text-[10px] font-mono opacity-75">/{totalStagedAcrossPages} total</span>
                )}
              </button>
            </div>
          </div>

          {showStagingTray && (
            <div className="mb-2.5 peri-surface p-2.5 flex flex-col gap-2 shrink-0 no-print">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-sans font-bold uppercase tracking-widest text-[var(--peri-text-muted)]">
                  {activePage.name} Staging Tray ({paragraphs.length})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCommit('both')}
                    disabled={paragraphs.length === 0}
                    className="peri-button min-h-[24px] px-2 text-[10px]"
                  >
                    Commit ({paragraphs.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCommit('special')}
                    disabled={paragraphs.length === 0}
                    className="peri-button peri-button--primary min-h-[24px] px-2 text-[10px]"
                  >
                    Special Commit
                  </button>
                  {paragraphs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleClearAll('builder')}
                      className="peri-button peri-button--danger min-h-[24px] px-2 text-[10px]"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowStagingTray(false)}
                    className="p-0.5 text-[var(--peri-text-muted)] hover:text-[var(--peri-text)] cursor-pointer"
                    title="Close staging tray"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {paragraphs.length === 0 ? (
                <p className="text-xs font-sans text-[var(--peri-text-muted)] m-0">
                  Nothing staged on {activePage.name} yet. Fill page fields and click Send to Staging, or stage blocks using a Writer component.
                </p>
              ) : (
                <div className="max-h-36 overflow-y-auto custom-scrollbar flex flex-col gap-1 px-1">
                  {paragraphs.map((p, index) => renderParagraph(p, index, 'builder'))}
                </div>
              )}
            </div>
          )}

          {/* Freeform Snap-to-Grid Canvas + Upper-Right Template Edit Panel */}
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3 items-stretch overflow-hidden">
            <CanvasWorkspace
              items={activeForm.canvasItems}
              isEditMode={isTemplateEditOpen && permissions.canManageForms}
              canManageForms={permissions.canManageForms}
              selectedItemId={selectedCanvasItemId}
              onSelectItem={setSelectedCanvasItemId}
              onUpdateItem={handleUpdateCanvasItem}
              onDeleteItem={handleDeleteCanvasItem}
              onDropNewItem={handleDropNewCanvasItem}
              onOpenTemplateEditor={() => setIsTemplateEditOpen(true)}
              canvasValues={activePage.canvasValues}
              onChangeValue={(id, value) =>
                updateActivePage((page) => ({
                  ...page,
                  canvasValues: { ...page.canvasValues, [id]: value },
                }))
              }
              renderWorkspaceComponent={renderWorkspaceComponent}
            />

            {isTemplateEditOpen && permissions.canManageForms && (
              <TemplateEditPanel
                template={activeForm}
                isBuiltin={isActiveBuiltin}
                selectedItem={selectedCanvasItem}
                onClose={() => setIsTemplateEditOpen(false)}
                onAddPreset={(preset) => handleAddPresetToCanvas(preset)}
                onUpdateItem={handleUpdateCanvasItem}
                onDuplicateItem={handleDuplicateCanvasItem}
                onDeleteItem={handleDeleteCanvasItem}
                onUpdateTemplateMeta={persistActiveTemplatePatch}
                onClearCanvas={() => {
                  persistActiveTemplatePatch({ canvasItems: [] });
                  setSelectedCanvasItemId(null);
                }}
                onCreateBlankTemplate={handleCreateBlankTemplate}
                onDuplicateTemplate={handleDuplicateActiveTemplate}
                onResetBuiltinTemplate={handleResetBuiltinTemplate}
                onDeleteCustomTemplate={() => handleDeleteCustomForm(activeForm.id)}
              />
            )}
          </div>
        </main>
      )}

      {/* 4. Clionidae Peri/Auth 36px Fixed Bottom Banner */}
      <footer className="page-banner page-banner--bottom no-print">
        <div className="page-banner__inner shell-frame">
          <div />
          <span>
            &copy; {new Date().getFullYear()}{' '}
            <a
              className="page-banner__footer-link"
              href="https://jeffersonwm.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Jefferson Williams
            </a>
            . All rights reserved.{' '}
            <a
              className="page-banner__footer-link"
              href="https://github.com/wmjefferson/"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
            .
          </span>
        </div>
      </footer>
    </div>
  );
}
