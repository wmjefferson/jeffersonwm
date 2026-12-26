import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  ArrowLeft, Printer, Copy, Check, Table, FileText,
  CheckCircle2, List, AlignLeft,
  ListOrdered, GripHorizontal, GripVertical, RefreshCw,
  AlignJustify, ArrowDownAZ, ArrowDown01, BarChart3,
  X, ChevronUp
} from 'lucide-react';
import { Paragraph, RebellionFormTemplate, Spacing } from '../types';

interface DBSheetViewProps {
  titles: string[];
  committedStandard: Paragraph[];
  committedSpecial: Paragraph[];
  activeForm: RebellionFormTemplate;
  fieldValues: Record<string, string>;
  onBack: () => void;
  spacing: Spacing;
}

type StreamFilter = 'both' | 'standard' | 'highlighted';
type OrderSort = 'first_created' | 'alpha';
type DisplayMode = 'table' | 'document';
type TextFormatMode = 'paragraph' | 'list' | 'bullet' | 'numbered';

export default function DBSheetView({
  titles,
  committedStandard,
  committedSpecial,
  activeForm,
  fieldValues,
  onBack,
}: DBSheetViewProps) {
  const [streamFilter, setStreamFilter] = useState<StreamFilter>('both');
  const [orderSort, setOrderSort] = useState<OrderSort>('first_created');

  const [displayMode, setDisplayMode] = useState<DisplayMode>('table');
  const [textFormatMode, setTextFormatMode] = useState<TextFormatMode>('paragraph');
  const [copiedSheet, setCopiedSheet] = useState(false);
  const [copiedFormatted, setCopiedFormatted] = useState(false);
  const [copiedRowIndex, setCopiedRowIndex] = useState<number | null>(null);

  const [showStatsModal, setShowStatsModal] = useState(false);

  const [splitRatio, setSplitRatio] = useState<number>(50);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [isLandscape, setIsLandscape] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 768;
    }
    return true;
  });
  const mainSplitContainerRef = useRef<HTMLDivElement>(null);
  const isLandscapeRef = useRef(isLandscape);

  useEffect(() => {
    isLandscapeRef.current = isLandscape;
  }, [isLandscape]);

  useEffect(() => {
    const checkOrientation = () => {
      const landscape = window.innerWidth >= 768;
      setIsLandscape(landscape);
      isLandscapeRef.current = landscape;
    };

    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);

    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  useEffect(() => {
    const handlePointerMove = (clientX: number, clientY: number) => {
      if (!mainSplitContainerRef.current) return;
      const rect = mainSplitContainerRef.current.getBoundingClientRect();
      const currentIsLandscape = isLandscapeRef.current;

      if (currentIsLandscape) {
        if (rect.width <= 0) return;
        const offsetX = clientX - rect.left;
        const rawPercent = (offsetX / rect.width) * 100;
        const clamped = Math.min(75, Math.max(25, rawPercent));
        setSplitRatio(clamped);
      } else {
        if (rect.height <= 0) return;
        const offsetY = clientY - rect.top;
        const rawPercent = (offsetY / rect.height) * 100;
        const clamped = Math.min(75, Math.max(25, rawPercent));
        setSplitRatio(clamped);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingSplit) return;
      e.preventDefault();
      handlePointerMove(e.clientX, e.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDraggingSplit || !e.touches[0]) return;
      if (e.cancelable) e.preventDefault();
      handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
    };

    const handlePointerUp = () => {
      if (isDraggingSplit) {
        setIsDraggingSplit(false);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };

    if (isDraggingSplit) {
      document.body.style.cursor = isLandscape ? 'col-resize' : 'row-resize';
      document.body.style.userSelect = 'none';
      window.addEventListener('mousemove', handleMouseMove, { passive: false });
      window.addEventListener('mouseup', handlePointerUp);
      window.addEventListener('touchmove', handleTouchMove, { passive: false });
      window.addEventListener('touchend', handlePointerUp);
      window.addEventListener('touchcancel', handlePointerUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handlePointerUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handlePointerUp);
      window.removeEventListener('touchcancel', handlePointerUp);
    };
  }, [isDraggingSplit, isLandscape]);

  const standardWithMeta = useMemo(() => committedStandard.map((item, idx) => ({
    ...item,
    type: 'standard' as const,
    originalOrder: idx,
  })), [committedStandard]);

  const specialWithMeta = useMemo(() => committedSpecial.map((item, idx) => ({
    ...item,
    type: 'highlighted' as const,
    originalOrder: committedStandard.length + idx,
  })), [committedSpecial, committedStandard.length]);

  const displayedRecords = useMemo(() => {
    let items: Array<Paragraph & { type: 'standard' | 'highlighted'; originalOrder: number }> = [];
    if (streamFilter === 'both') {
      items = [...standardWithMeta, ...specialWithMeta];
    } else if (streamFilter === 'standard') {
      items = [...standardWithMeta];
    } else {
      items = [...specialWithMeta];
    }

    if (orderSort === 'alpha') {
      items.sort((a, b) => a.text.localeCompare(b.text, undefined, { sensitivity: 'base', numeric: true }));
    } else {
      items.sort((a, b) => a.originalOrder - b.originalOrder);
    }

    return items;
  }, [streamFilter, orderSort, standardWithMeta, specialWithMeta]);

  const formattedText = useMemo(() => {
    if (displayedRecords.length === 0) return '';

    const cleanTexts = displayedRecords
      .map(r => r.text.trim())
      .filter(t => t.length > 0);

    if (textFormatMode === 'paragraph') {
      return cleanTexts.join(' ');
    } else if (textFormatMode === 'list') {
      return cleanTexts.join('\n');
    } else if (textFormatMode === 'bullet') {
      return cleanTexts.map(t => `• ${t}`).join('\n');
    } else if (textFormatMode === 'numbered') {
      return cleanTexts.map((t, i) => `${i + 1}. ${t}`).join('\n');
    }
    return cleanTexts.join(' ');
  }, [displayedRecords, textFormatMode]);

  const [customText, setCustomText] = useState<string | null>(null);
  const activeFormattedText = customText !== null ? customText : formattedText;

  const handleFormatChange = (mode: TextFormatMode) => {
    setTextFormatMode(mode);
    setCustomText(null);
  };

  const handleStreamFilterChange = (filter: StreamFilter) => {
    setStreamFilter(filter);
    setCustomText(null);
  };

  const handleOrderSortChange = (sort: OrderSort) => {
    setOrderSort(sort);
    setCustomText(null);
  };

  const currentDate = new Date().toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const handlePrint = () => {
    window.print();
  };

  const handleCopySheet = () => {
    const textToCopy = displayedRecords
      .map(r => `[${r.type.toUpperCase()}]\n${r.text}`)
      .join('\n\n---\n\n');

    navigator.clipboard.writeText(textToCopy);
    setCopiedSheet(true);
    setTimeout(() => setCopiedSheet(false), 2000);
  };

  const handleCopyFormatted = () => {
    navigator.clipboard.writeText(activeFormattedText);
    setCopiedFormatted(true);
    setTimeout(() => setCopiedFormatted(false), 2000);
  };

  const handleCopySingle = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedRowIndex(index);
    setTimeout(() => setCopiedRowIndex(null), 1500);
  };

  const metrics = useMemo(() => {
    const text = activeFormattedText;
    const trimmed = text.trim();

    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const charsTotal = text.length;
    const charsNoSpaces = text.replace(/\s/g, '').length;
    const lineBreaks = text ? (text.match(/\n/g) || []).length : 0;
    const paragraphsCount = trimmed
      ? trimmed.split(/\n\s*\n/).filter(p => p.trim().length > 0).length
      : 0;
    const totalLines = trimmed ? trimmed.split(/\n/).length : 0;
    const bulletsCount = text ? (text.match(/^\s*•/gm) || []).length : 0;
    const numberedCount = text ? (text.match(/^\s*\d+\./gm) || []).length : 0;
    const rawEntries = displayedRecords.length;

    return {
      words,
      charsTotal,
      charsNoSpaces,
      lineBreaks,
      paragraphsCount,
      totalLines,
      bulletsCount,
      numberedCount,
      rawEntries,
    };
  }, [activeFormattedText, displayedRecords.length]);

  return (
    <div className="shell-frame flex-1 py-4 px-4 flex flex-col min-h-0 overflow-hidden relative print-sheet-container">
      {/* Action & Navigation Sub-Header */}
      <div className="mb-3 pb-2.5 border-b border-[var(--peri-border)] flex flex-wrap items-center justify-between gap-3 shrink-0 no-print">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="peri-button"
            title="Return to writing editor"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Editor</span>
          </button>
          <div className="flex items-baseline gap-2 min-w-0">
            <h1 className="font-sans text-xl md:text-2xl font-bold text-[var(--peri-text)] tracking-tight truncate">
              {titles[0] || "Committed Sheet"}
            </h1>
            <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 border border-[var(--peri-border)] text-[var(--peri-text-muted)] shrink-0">
              {activeForm.name}
            </span>
            {titles.length > 1 && (
              <span className="font-sans text-xs text-[var(--peri-text-muted)] shrink-0">
                + {titles.length - 1} subtitle{titles.length > 2 ? 's' : ''}
              </span>
            )}
          </div>
        </div>

        {/* Sort, Filter & Print Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Stream Selector */}
          <div className="peri-control-group" title="Stream filter">
            <button
              type="button"
              onClick={() => handleStreamFilterChange('both')}
              className={`peri-pill-btn ${streamFilter === 'both' ? 'is-accent' : ''}`}
              title={`Include both ${activeForm.primaryStreamLabel} and ${activeForm.secondaryStreamLabel}`}
            >
              Both ({standardWithMeta.length + specialWithMeta.length})
            </button>
            <button
              type="button"
              onClick={() => handleStreamFilterChange('standard')}
              className={`peri-pill-btn ${streamFilter === 'standard' ? 'is-active' : ''}`}
              title={`Include ${activeForm.primaryStreamLabel} only`}
            >
              {activeForm.primaryStreamLabel} ({standardWithMeta.length})
            </button>
            <button
              type="button"
              onClick={() => handleStreamFilterChange('highlighted')}
              className={`peri-pill-btn ${streamFilter === 'highlighted' ? 'is-accent' : ''}`}
              title={`Include ${activeForm.secondaryStreamLabel} only`}
            >
              {activeForm.secondaryStreamLabel} ({specialWithMeta.length})
            </button>
          </div>

          {/* Sort Order */}
          <div className="peri-control-group" title="Sort order">
            <button
              type="button"
              onClick={() => handleOrderSortChange('first_created')}
              className={`peri-pill-btn ${orderSort === 'first_created' ? 'is-active' : ''}`}
              title="Order by creation sequence"
            >
              <ArrowDown01 className="w-3 h-3 text-[var(--peri-active-blue)]" />
              <span>First Created</span>
            </button>
            <button
              type="button"
              onClick={() => handleOrderSortChange('alpha')}
              className={`peri-pill-btn ${orderSort === 'alpha' ? 'is-active' : ''}`}
              title="Sort alphabetically A-Z"
            >
              <ArrowDownAZ className="w-3 h-3 text-[var(--peri-active-blue)]" />
              <span>Alpha (A-Z)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handlePrint}
            className="peri-button"
            title="Print or export PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>

          <span className="font-sans text-[11px] text-[var(--peri-text-muted)] hidden xl:inline">
            {currentDate}
          </span>
        </div>
      </div>

      {/* Print Title */}
      <div className="hidden print-only mb-4 border-b border-black pb-2">
        <h1 className="text-2xl font-bold text-black">{titles[0] || "Committed Sheet"}</h1>
        {titles.slice(1).map((t, idx) => (
          <p key={idx} className="text-sm text-black">{t}</p>
        ))}
        <p className="text-xs text-black mt-1">
          Form: {activeForm.name} • {currentDate}
        </p>
        {activeForm.fields.some((f) => Boolean(fieldValues[f.id]?.trim())) && (
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-black">
            {activeForm.fields
              .filter((f) => Boolean(fieldValues[f.id]?.trim()))
              .map((f) => (
                <span key={f.id}>
                  <strong>{f.label}:</strong> {fieldValues[f.id]}
                </span>
              ))}
          </div>
        )}
      </div>

      {/* Filled Worksheet Fields Bar (Screen) */}
      {activeForm.fields.some((f) => Boolean(fieldValues[f.id]?.trim())) && (
        <div className="mb-3 px-3 py-1.5 peri-surface-header flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-sans no-print shrink-0">
          {activeForm.fields
            .filter((f) => Boolean(fieldValues[f.id]?.trim()))
            .map((f) => (
              <div key={f.id} className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--peri-text-muted)]">
                  {f.label}:
                </span>
                <span className="text-[var(--peri-text)] font-medium">{fieldValues[f.id]}</span>
              </div>
            ))}
        </div>
      )}

      {/* Split Area: Left DB Sheet vs Right Formatted Text Box */}
      <div
        ref={mainSplitContainerRef}
        className={`flex-1 min-h-0 flex ${isLandscape ? 'flex-row' : 'flex-col'} relative select-none`}
      >
        {/* Left / Top Side: DB Sheet Entries View */}
        <div
          style={isLandscape ? { width: `calc(${splitRatio}% - 10px)` } : { height: `calc(${splitRatio}% - 10px)` }}
          className="peri-surface flex flex-col min-w-0 min-h-0 overflow-hidden p-3.5"
        >
          {/* Left Header Controls */}
          <div className="flex items-center justify-between mb-3 shrink-0 pb-2.5 border-b border-[var(--peri-border)]">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-sans text-[var(--peri-text-muted)] uppercase tracking-widest font-bold">
                Committed Sheet Entries
              </span>
              <span className="text-[10px] font-mono bg-[var(--peri-surface-header)] px-2 py-0.5 text-[var(--peri-text-muted)] border border-[var(--peri-border)]">
                {displayedRecords.length}
              </span>
            </div>

            {/* Left View Switcher & Copy */}
            <div className="flex items-center gap-1.5 no-print">
              <div className="peri-control-group">
                <button
                  type="button"
                  onClick={() => setDisplayMode('table')}
                  className={`peri-pill-btn ${displayMode === 'table' ? 'is-active' : ''}`}
                  title="Table Ledger Mode"
                >
                  <Table className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMode('document')}
                  className={`peri-pill-btn ${displayMode === 'document' ? 'is-active' : ''}`}
                  title="Document Stream Mode"
                >
                  <FileText className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleCopySheet}
                className="peri-button text-[11px]"
                title="Copy all sheet entries"
              >
                {copiedSheet ? <Check className="w-3 h-3 text-[var(--peri-success)]" /> : <Copy className="w-3 h-3" />}
                <span>{copiedSheet ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Left Scrollable Content */}
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 min-h-0">
            {displayedRecords.length === 0 ? (
              <div className="h-full py-12 flex flex-col items-center justify-center border border-dashed border-[var(--peri-border)] text-center">
                <p className="text-[var(--peri-text-muted)] text-xs font-sans uppercase tracking-wider mb-1">
                  No committed blocks for this selection
                </p>
                <p className="text-[var(--peri-text-muted)] opacity-70 text-[11px]">
                  Commit blocks in the editor to populate the sheet.
                </p>
              </div>
            ) : displayMode === 'table' ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--peri-border)] text-[10px] font-sans uppercase tracking-widest text-[var(--peri-text-muted)] bg-[var(--peri-surface-header)] sticky top-0">
                    <th className="py-2 px-2.5 w-24">Stream</th>
                    <th className="py-2 px-3">Committed Text</th>
                    <th className="py-2 px-2 text-right no-print w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--peri-border)] font-sans">
                  {displayedRecords.map((record, index) => {
                    const isHigh = record.type === 'highlighted';
                    return (
                      <tr
                        key={index}
                        className="transition-colors hover:bg-[var(--peri-surface-hover)]"
                        style={isHigh ? { backgroundColor: 'var(--highlight-bg)' } : undefined}
                      >
                        <td className="py-2.5 px-2.5 align-top">
                          <span
                            className="inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider border"
                            style={
                              isHigh
                                ? {
                                    backgroundColor: 'var(--highlight-bg)',
                                    color: 'var(--highlight-text)',
                                    borderColor: 'var(--highlight-border)',
                                  }
                                : {
                                    backgroundColor: 'var(--peri-surface-header)',
                                    color: 'var(--peri-text-muted)',
                                    borderColor: 'var(--peri-border)',
                                  }
                            }
                          >
                            {isHigh ? activeForm.secondaryStreamLabel : activeForm.primaryStreamLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 align-top">
                          <div
                            className={`whitespace-pre-wrap print-black-text ${
                              record.isBold ? 'font-bold' : ''
                            } ${record.isItalic ? 'italic' : ''} ${
                              record.fontFamily === 'serif'
                                ? 'font-serif'
                                : record.fontFamily === 'mono'
                                  ? 'font-mono'
                                  : record.fontFamily === 'sans'
                                    ? 'font-sans'
                                    : ''
                            }`}
                            style={{ color: isHigh ? 'var(--highlight-text)' : 'var(--peri-text)' }}
                          >
                            {record.text}
                          </div>
                          {record.file && (
                            <div className="mt-1.5 text-[11px] text-[var(--peri-text-muted)] flex items-center gap-1 bg-[var(--peri-surface-header)] px-1.5 py-0.5 w-fit border border-[var(--peri-border)]">
                              <FileText className="w-2.5 h-2.5 text-[var(--peri-active-blue)]" />
                              <span className="font-mono text-[10px]">{record.file.name}</span>
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-right align-top no-print">
                          <button
                            type="button"
                            onClick={() => handleCopySingle(record.text, index)}
                            className="p-1 text-[var(--peri-text-muted)] hover:text-[var(--peri-text)] transition-colors cursor-pointer"
                            title="Copy entry text"
                          >
                            {copiedRowIndex === index ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--peri-success)]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="space-y-2.5">
                {displayedRecords.map((record, index) => {
                  const isHigh = record.type === 'highlighted';
                  return (
                    <div
                      key={index}
                      className="p-3 border transition-colors"
                      style={
                        isHigh
                          ? {
                              backgroundColor: 'var(--highlight-bg)',
                              borderColor: 'var(--highlight-border)',
                              color: 'var(--highlight-text)',
                            }
                          : {
                              backgroundColor: 'var(--peri-surface-header)',
                              borderColor: 'var(--peri-border)',
                              color: 'var(--peri-text)',
                            }
                      }
                    >
                      <div className="flex items-center justify-between mb-1 text-[9px] font-mono uppercase tracking-wider opacity-70">
                        <span>{isHigh ? activeForm.secondaryStreamLabel : activeForm.primaryStreamLabel}</span>
                      </div>
                      <p
                        className={`whitespace-pre-wrap text-sm leading-relaxed print-black-text ${
                          record.isBold ? 'font-bold' : ''
                        } ${record.isItalic ? 'italic' : ''} ${
                          record.fontFamily === 'serif'
                            ? 'font-serif'
                            : record.fontFamily === 'mono'
                              ? 'font-mono'
                              : record.fontFamily === 'sans'
                                ? 'font-sans'
                                : ''
                        }`}
                      >
                        {record.text}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Left Footer Summary */}
          <div className="mt-2.5 pt-2 border-t border-[var(--peri-border)] flex items-center justify-between text-[10px] font-sans text-[var(--peri-text-muted)] shrink-0">
            <span className="uppercase font-semibold">{streamFilter} • {orderSort === 'alpha' ? 'A-Z' : 'First Created'}</span>
            <span className="font-mono">Std: {standardWithMeta.length} | High: {specialWithMeta.length}</span>
          </div>
        </div>

        {/* Draggable Divider Border Line Between Halves */}
        <div
          onMouseDown={(e) => {
            e.preventDefault();
            setIsDraggingSplit(true);
          }}
          onTouchStart={() => {
            setIsDraggingSplit(true);
          }}
          onDoubleClick={() => setSplitRatio(50)}
          onKeyDown={(e) => {
            if (isLandscape) {
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setSplitRatio(prev => Math.max(25, prev - 5));
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                setSplitRatio(prev => Math.min(75, prev + 5));
              }
            } else {
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSplitRatio(prev => Math.max(25, prev - 5));
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSplitRatio(prev => Math.min(75, prev + 5));
              }
            }
          }}
          tabIndex={0}
          role="separator"
          aria-valuenow={Math.round(splitRatio)}
          aria-valuemin={25}
          aria-valuemax={75}
          aria-label="Resize border between sheet entries and formatted text box"
          className={`group relative flex items-center justify-center select-none shrink-0 outline-none touch-none no-print ${
            isLandscape
              ? 'w-5 my-0 cursor-col-resize h-full self-stretch'
              : 'h-5 mx-0 cursor-row-resize w-full self-stretch'
          }`}
          title={`Drag to resize (${isLandscape ? 'left/right' : 'higher/lower'}, 25% - 75%), double click to center`}
        >
          <div
            className={`transition-all duration-150 ${
              isLandscape ? 'h-full w-[1px]' : 'w-full h-[1px]'
            } peri-divider-line ${isDraggingSplit ? 'is-dragging' : ''}`}
          />
          <div
            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 flex items-center justify-center transition-all duration-150 z-20 peri-divider-pill ${
              isDraggingSplit ? 'is-dragging scale-110' : 'group-hover:text-[var(--peri-text)]'
            }`}
          >
            {isLandscape ? <GripVertical className="w-3.5 h-3.5" /> : <GripHorizontal className="w-3.5 h-3.5" />}
          </div>
        </div>

        {/* Right / Bottom Side: Formatted Text Box */}
        <div
          style={isLandscape ? { width: `calc(${100 - splitRatio}% - 10px)` } : { height: `calc(${100 - splitRatio}% - 10px)` }}
          className="peri-surface flex flex-col min-w-0 min-h-0 overflow-hidden p-3.5"
        >
          {/* Right Header Controls: Format Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 shrink-0 pb-2.5 border-b border-[var(--peri-border)]">
            <span className="text-[11px] font-sans text-[var(--peri-text-muted)] uppercase tracking-widest font-bold">
              Formatted Text
            </span>

            <div className="peri-control-group no-print">
              <button
                type="button"
                onClick={() => handleFormatChange('paragraph')}
                className={`peri-pill-btn ${textFormatMode === 'paragraph' ? 'is-accent' : ''}`}
                title="Single combined paragraph with spaces, no line breaks"
              >
                <AlignJustify className="w-3 h-3" />
                <span>Paragraph</span>
              </button>
              <button
                type="button"
                onClick={() => handleFormatChange('list')}
                className={`peri-pill-btn ${textFormatMode === 'list' ? 'is-accent' : ''}`}
                title="List with line breaks, no bullets"
              >
                <AlignLeft className="w-3 h-3" />
                <span>List</span>
              </button>
              <button
                type="button"
                onClick={() => handleFormatChange('bullet')}
                className={`peri-pill-btn ${textFormatMode === 'bullet' ? 'is-accent' : ''}`}
                title="Bulleted list with line breaks"
              >
                <List className="w-3 h-3" />
                <span>Bulleted</span>
              </button>
              <button
                type="button"
                onClick={() => handleFormatChange('numbered')}
                className={`peri-pill-btn ${textFormatMode === 'numbered' ? 'is-accent' : ''}`}
                title="Numbered list with line breaks"
              >
                <ListOrdered className="w-3 h-3" />
                <span>Numbered</span>
              </button>

              {customText !== null && (
                <button
                  type="button"
                  onClick={() => setCustomText(null)}
                  className="peri-pill-btn"
                  title="Reset to generated format"
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Right Textarea Formatted Output */}
          <div className="flex-1 flex flex-col min-h-0 relative">
            <textarea
              value={activeFormattedText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="Commit text blocks in editor to generate formatted output here."
              className="w-full flex-1 min-h-0 bg-[var(--peri-bg)] border border-[var(--peri-border)] p-3.5 font-sans text-sm text-[var(--peri-text)] leading-relaxed outline-none resize-none focus:border-[var(--peri-border-hover)] transition-colors custom-scrollbar print-black-text"
              spellCheck={false}
            />
          </div>

          {/* Right Footer Stats & Popup Toggle */}
          <div className="mt-2.5 pt-2 border-t border-[var(--peri-border)] flex items-center justify-between text-[10px] font-sans text-[var(--peri-text-muted)] shrink-0 no-print">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowStatsModal(prev => !prev)}
                className={`peri-button text-[10px] min-h-[24px] px-2 ${showStatsModal ? 'peri-button--primary' : ''}`}
                title="Toggle detailed count statistics popup"
              >
                <BarChart3 className="w-3 h-3" />
                <span>Count</span>
                <ChevronUp className={`w-3 h-3 transition-transform ${showStatsModal ? 'rotate-180' : ''}`} />
              </button>
              <span>•</span>
              <span>{metrics.words} words</span>
              <span>•</span>
              <span>{metrics.charsTotal} chars</span>
            </div>

            <div className="flex items-center gap-2">
              {customText !== null && <span className="italic opacity-80 mr-1">Edited</span>}
              <button
                type="button"
                onClick={handleCopyFormatted}
                disabled={!activeFormattedText.trim()}
                className={`peri-button min-h-[24px] px-2.5 text-[10px] ${
                  activeFormattedText.trim() ? 'peri-button--primary' : ''
                }`}
                title="Copy formatted text"
              >
                {copiedFormatted ? <Check className="w-3 h-3 text-[var(--peri-success)]" /> : <Copy className="w-3 h-3" />}
                <span>{copiedFormatted ? 'Copied' : 'Copy Text'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Detailed Count Statistics Popup Modal */}
      {showStatsModal && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/25 no-print"
            onClick={() => setShowStatsModal(false)}
          />
          <div className="fixed bottom-12 right-12 z-50 peri-card shadow-2xl p-4 w-72 md:w-80 no-print">
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-[var(--peri-border)]">
              <div className="flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-[var(--peri-active-blue)]" />
                <span className="font-sans font-bold text-xs uppercase tracking-wider text-[var(--peri-text)]">
                  Detailed Count Statistics
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowStatsModal(false)}
                className="p-1 text-[var(--peri-text-muted)] hover:text-[var(--peri-text)] cursor-pointer"
                title="Close popup"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-sans">
              <div className="peri-surface-header p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[var(--peri-text-muted)]">Words</div>
                <div className="text-base font-bold font-mono text-[var(--peri-text)] mt-0.5">{metrics.words}</div>
              </div>

              <div className="peri-surface-header p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[var(--peri-text-muted)]">Characters (all)</div>
                <div className="text-base font-bold font-mono text-[var(--peri-text)] mt-0.5">{metrics.charsTotal}</div>
              </div>

              <div className="peri-surface-header p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[var(--peri-text-muted)]">Chars (no spaces)</div>
                <div className="text-base font-bold font-mono text-[var(--peri-text)] mt-0.5">{metrics.charsNoSpaces}</div>
              </div>

              <div className="peri-surface-header p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[var(--peri-text-muted)]">Paragraphs</div>
                <div className="text-base font-bold font-mono text-[var(--peri-text)] mt-0.5">{metrics.paragraphsCount}</div>
              </div>

              <div className="peri-surface-header p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[var(--peri-text-muted)]">Line Breaks (\n)</div>
                <div className="text-base font-bold font-mono text-[var(--peri-text)] mt-0.5">{metrics.lineBreaks}</div>
              </div>

              <div className="peri-surface-header p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-[var(--peri-text-muted)]">
                  {textFormatMode === 'bullet' ? 'Bullets (•)' : textFormatMode === 'numbered' ? 'Numbered (1...)' : 'List Lines'}
                </div>
                <div className="text-base font-bold font-mono text-[var(--peri-text)] mt-0.5">
                  {textFormatMode === 'bullet' ? metrics.bulletsCount : textFormatMode === 'numbered' ? metrics.numberedCount : metrics.totalLines}
                </div>
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-[var(--peri-border)] flex items-center justify-between text-[10px] font-sans text-[var(--peri-text-muted)]">
              <span>Raw Sheet Entries: <strong className="text-[var(--peri-text)] font-mono">{metrics.rawEntries}</strong></span>
              <span className="uppercase">{textFormatMode} Mode</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
