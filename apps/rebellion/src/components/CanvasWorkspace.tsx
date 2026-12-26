import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GripHorizontal, Plus, Trash2 } from 'lucide-react';
import { CanvasItemConfig, CanvasItemType, FontFamily, FontSize } from '../types';

interface CanvasWorkspaceProps {
  items: CanvasItemConfig[];
  isEditMode: boolean;
  canManageForms: boolean;
  selectedItemId: string | null;
  onSelectItem: (id: string | null) => void;
  onUpdateItem: (id: string, patch: Partial<CanvasItemConfig>) => void;
  onDeleteItem: (id: string) => void;
  onDropNewItem: (type: CanvasItemType, col: number, row: number) => void;
  onOpenTemplateEditor: () => void;
  canvasValues: Record<string, string | boolean>;
  onChangeValue: (id: string, value: string | boolean) => void;
  renderWorkspaceComponent: (item: CanvasItemConfig) => React.ReactNode;
}

interface GhostBox {
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
  snapLabel?: string;
}

const GRID_GAP = 8;
const ROW_PITCH = 52; // 44px row + 8px gap

function getItemFontClass(fontFamily?: FontFamily): string {
  if (fontFamily === 'serif') return 'font-serif';
  if (fontFamily === 'mono') return 'font-mono';
  if (fontFamily === 'system') return 'font-[system-ui]';
  return 'font-sans';
}

function getItemSizeClass(fontSize?: FontSize): string {
  if (fontSize === 'small') return 'text-xs';
  if (fontSize === 'large') return 'text-base';
  if (fontSize === 'xlarge') return 'text-lg';
  return 'text-sm';
}

export default function CanvasWorkspace({
  items,
  isEditMode,
  canManageForms,
  selectedItemId,
  onSelectItem,
  onUpdateItem,
  onDeleteItem,
  onDropNewItem,
  onOpenTemplateEditor,
  canvasValues,
  onChangeValue,
  renderWorkspaceComponent,
}: CanvasWorkspaceProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [ghost, setGhost] = useState<GhostBox | null>(null);
  const [dragState, setDragState] = useState<{
    mode: 'move' | 'resize';
    item: CanvasItemConfig;
    startX: number;
    startY: number;
  } | null>(null);

  const sortedItems = useMemo(
    () =>
      [...items].sort((a, b) => {
        if (a.row !== b.row) return a.row - b.row;
        return a.col - b.col;
      }),
    [items],
  );

  const computeGridMetrics = () => {
    const rect = gridRef.current?.getBoundingClientRect();
    const width = rect?.width || 960;
    const colPitch = Math.max(24, (width + GRID_GAP) / 12);
    return { rect, colPitch };
  };

  const snapWithPeers = (
    itemId: string,
    rawCol: number,
    rawRow: number,
    colSpan: number,
    rowSpan: number,
    mode: 'move' | 'resize',
  ): GhostBox => {
    const peers = items.filter((other) => other.id !== itemId);
    let col = Math.max(1, Math.min(13 - colSpan, rawCol));
    let row = Math.max(1, rawRow);
    let nextColSpan = Math.max(1, Math.min(13 - col, colSpan));
    let nextRowSpan = Math.max(1, Math.min(14, rowSpan));
    const snaps: string[] = [];

    if (mode === 'move') {
      const rightEdge = col + nextColSpan;
      for (const peer of peers) {
        const peerRight = peer.col + peer.colSpan;
        if (col === peer.col || Math.abs(col - peer.col) <= 0) {
          snaps.push('L-align');
        } else if (rightEdge === peerRight) {
          snaps.push('R-align');
        } else if (col === peerRight) {
          snaps.push('edge-snap');
        } else if (rightEdge === peer.col) {
          snaps.push('edge-snap');
        }
        if (row === peer.row || row === peer.row + peer.rowSpan) {
          snaps.push('row-snap');
        }
      }
    } else {
      const targetRight = col + nextColSpan;
      const targetBottom = row + nextRowSpan;
      for (const peer of peers) {
        const peerRight = peer.col + peer.colSpan;
        const peerBottom = peer.row + peer.rowSpan;
        if (targetRight === peerRight || targetRight === peer.col) {
          snaps.push('W-snap');
        }
        if (targetBottom === peerBottom || targetBottom === peer.row) {
          snaps.push('H-snap');
        }
      }
    }

    return {
      col,
      row,
      colSpan: nextColSpan,
      rowSpan: nextRowSpan,
      snapLabel: snaps.length > 0 ? Array.from(new Set(snaps)).join(' • ') : `col ${col}, row ${row}`,
    };
  };

  useEffect(() => {
    if (!dragState) return;

    const handleMove = (clientX: number, clientY: number) => {
      const { colPitch } = computeGridMetrics();
      const deltaCols = Math.round((clientX - dragState.startX) / colPitch);
      const deltaRows = Math.round((clientY - dragState.startY) / ROW_PITCH);

      if (dragState.mode === 'move') {
        const snapped = snapWithPeers(
          dragState.item.id,
          dragState.item.col + deltaCols,
          dragState.item.row + deltaRows,
          dragState.item.colSpan,
          dragState.item.rowSpan,
          'move',
        );
        setGhost(snapped);
      } else {
        const snapped = snapWithPeers(
          dragState.item.id,
          dragState.item.col,
          dragState.item.row,
          dragState.item.colSpan + deltaCols,
          dragState.item.rowSpan + deltaRows,
          'resize',
        );
        setGhost(snapped);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      e.preventDefault();
      handleMove(e.clientX, e.clientY);
    };

    const onPointerUp = () => {
      setGhost((currentGhost) => {
        if (currentGhost) {
          onUpdateItem(dragState.item.id, {
            col: currentGhost.col,
            row: currentGhost.row,
            colSpan: currentGhost.colSpan,
            rowSpan: currentGhost.rowSpan,
          });
        }
        return null;
      });
      setDragState(null);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.body.style.cursor = dragState.mode === 'move' ? 'grabbing' : 'nwse-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [dragState, items, onUpdateItem]);

  const handleCanvasDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!isEditMode) return;
    if (!e.dataTransfer.types.includes('application/x-rebellion-component')) return;
    e.preventDefault();
    const { rect, colPitch } = computeGridMetrics();
    if (!rect) return;
    const rawCol = Math.max(1, Math.min(12, Math.floor((e.clientX - rect.left) / colPitch) + 1));
    const rawRow = Math.max(1, Math.floor((e.clientY - rect.top) / ROW_PITCH) + 1);
    setGhost({
      col: Math.min(rawCol, 9),
      row: rawRow,
      colSpan: 4,
      rowSpan: 2,
      snapLabel: `Drop @ col ${Math.min(rawCol, 9)}, row ${rawRow}`,
    });
  };

  const handleCanvasDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (!isEditMode) return;
    const componentType = e.dataTransfer.getData('application/x-rebellion-component') as CanvasItemType;
    setGhost(null);
    if (!componentType) return;
    e.preventDefault();
    const { rect, colPitch } = computeGridMetrics();
    if (!rect) {
      onDropNewItem(componentType, 1, 1);
      return;
    }
    const rawCol = Math.max(1, Math.min(12, Math.floor((e.clientX - rect.left) / colPitch) + 1));
    const rawRow = Math.max(1, Math.floor((e.clientY - rect.top) / ROW_PITCH) + 1);
    onDropNewItem(componentType, rawCol, rawRow);
  };

  const renderFieldInput = (item: CanvasItemConfig) => {
    const rawValue = canvasValues[item.id] ?? item.defaultValue ?? '';
    const strValue = typeof rawValue === 'string' ? rawValue : '';
    const fontClass = getItemFontClass(item.fontFamily);
    const sizeClass = getItemSizeClass(item.fontSize);

    if (item.type === 'heading-block') {
      return (
        <div
          className={`h-full flex items-center border-b border-[var(--peri-border)] px-1 font-bold uppercase tracking-wider text-[var(--peri-text)] ${fontClass} ${sizeClass}`}
        >
          {item.label || 'Section Heading'}
        </div>
      );
    }

    if (item.type === 'checkbox-input') {
      const checked = Boolean(canvasValues[item.id]);
      return (
        <label className="flex items-center gap-2.5 cursor-pointer py-1">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => onChangeValue(item.id, e.target.checked)}
            className="w-4 h-4 accent-[var(--peri-accent)] cursor-pointer"
          />
          <span className={`text-[var(--peri-text)] ${fontClass} ${sizeClass}`}>
            {item.label}
            {item.required ? ' *' : ''}
          </span>
        </label>
      );
    }

    return (
      <div className="flex flex-col gap-1.5 h-full min-h-0">
        <div className="flex items-center justify-between gap-2 shrink-0">
          <label className="worksheet-cell__label">
            {item.label}
            {item.required ? ' *' : ''}
          </label>
          {item.sendAsSpecial && (
            <span
              className="text-[9px] font-mono uppercase px-1 border"
              style={{
                borderColor: 'var(--highlight-border)',
                color: 'var(--highlight-text)',
                backgroundColor: 'var(--highlight-bg)',
              }}
            >
              Special
            </span>
          )}
        </div>

        {item.type === 'textarea-input' || ((item.type === 'text-input' || item.type === 'tags-input') && item.rowSpan >= 3) ? (
          <textarea
            value={strValue}
            placeholder={item.placeholder || `Enter ${item.label.toLowerCase()}...`}
            onChange={(e) => onChangeValue(item.id, e.target.value)}
            className={`peri-input w-full flex-1 h-full min-h-0 resize-none ${fontClass} ${sizeClass}`}
          />
        ) : item.type === 'select-input' ? (
          <select
            value={strValue}
            onChange={(e) => onChangeValue(item.id, e.target.value)}
            className={`peri-select w-full flex-1 min-h-0 ${fontClass} ${sizeClass}`}
          >
            <option value="">{item.placeholder || `Select ${item.label}...`}</option>
            {(item.options || []).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={item.type === 'date-input' ? 'date' : item.type === 'number-input' ? 'number' : 'text'}
            value={strValue}
            placeholder={item.placeholder || `Enter ${item.label.toLowerCase()}...`}
            onChange={(e) => onChangeValue(item.id, e.target.value)}
            className={`peri-input w-full flex-1 h-full min-h-0 ${fontClass} ${sizeClass}`}
          />
        )}
      </div>
    );
  };

  const isFieldItem = (type: CanvasItemType) =>
    [
      'text-input',
      'textarea-input',
      'number-input',
      'date-input',
      'select-input',
      'checkbox-input',
      'tags-input',
      'heading-block',
    ].includes(type);

  return (
    <div
      ref={gridRef}
      onClick={(e) => {
        if (isEditMode && e.target === e.currentTarget) {
          onSelectItem(null);
        }
      }}
      onDragOver={handleCanvasDragOver}
      onDragLeave={() => {
        if (!dragState) setGhost(null);
      }}
      onDrop={handleCanvasDrop}
      className={`rebellion-canvas-grid flex-1 min-h-[320px] overflow-y-auto custom-scrollbar p-1 ${
        isEditMode ? 'is-editing border border-dashed border-[var(--peri-border)]' : ''
      }`}
    >
      {sortedItems.length === 0 ? (
        <div
          className="col-span-full min-h-[260px] flex flex-col items-center justify-center gap-3 border border-dashed border-[var(--peri-border)] p-6 text-center bg-[var(--peri-surface)]"
          style={{ gridColumn: '1 / -1', gridRow: '1 / span 5' }}
        >
          <p className="font-sans text-sm font-semibold text-[var(--peri-text)] m-0">
            Empty Template Workspace
          </p>
          <p className="font-sans text-xs text-[var(--peri-text-muted)] max-w-md m-0">
            {isEditMode
              ? 'Click or drag fields and workspace components from the Template Edit Panel on the upper right onto this snap-to-grid canvas.'
              : canManageForms
                ? 'This form starts blank. Open Edit Template on the upper right to place text fields and components.'
                : 'No blocks have been placed on this template yet.'}
          </p>
          {!isEditMode && canManageForms && (
            <button
              type="button"
              onClick={onOpenTemplateEditor}
              className="peri-button peri-button--primary"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Edit Template</span>
            </button>
          )}
        </div>
      ) : (
        sortedItems.map((item) => {
          const isSelected = isEditMode && selectedItemId === item.id;
          const isFramed = item.framed !== false;

          return (
            <div
              key={item.id}
              onClick={(e) => {
                if (isEditMode) {
                  e.stopPropagation();
                  onSelectItem(item.id);
                }
              }}
              style={{
                gridColumn: `${item.col} / span ${item.colSpan}`,
                gridRow: `${item.row} / span ${item.rowSpan}`,
                backgroundColor: item.accent ? 'var(--highlight-bg)' : undefined,
                borderColor: item.accent ? 'var(--highlight-border)' : undefined,
              }}
              className={`canvas-item ${isFramed ? 'peri-surface p-2.5' : ''} ${
                isSelected ? 'is-selected' : ''
              }`}
            >
              {isEditMode && (
                <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-[var(--peri-border)] bg-[var(--peri-surface-header)] -mx-1 px-1.5 py-0.5 text-[10px] font-mono text-[var(--peri-text-muted)] select-none shrink-0">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onSelectItem(item.id);
                      setDragState({
                        mode: 'move',
                        item,
                        startX: e.clientX,
                        startY: e.clientY,
                      });
                    }}
                    className="flex items-center gap-1 cursor-grab active:cursor-grabbing hover:text-[var(--peri-text)] truncate"
                    title="Drag to move (snaps to grid and nearby blocks)"
                  >
                    <GripHorizontal className="w-3 h-3 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <span>
                      {item.col}:{item.row} ({item.colSpan}×{item.rowSpan})
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteItem(item.id);
                      }}
                      className="p-0.5 text-[var(--peri-text-muted)] hover:text-[var(--peri-danger)] cursor-pointer"
                      title="Remove from template"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}

              <div className="flex-1 min-h-0 flex flex-col">
                {isFieldItem(item.type) ? renderFieldInput(item) : renderWorkspaceComponent(item)}
              </div>

              {isEditMode && (
                <div
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onSelectItem(item.id);
                    setDragState({
                      mode: 'resize',
                      item,
                      startX: e.clientX,
                      startY: e.clientY,
                    });
                  }}
                  className="canvas-resize-handle"
                  title="Drag to resize (snaps to grid & element edges)"
                >
                  ◢
                </div>
              )}
            </div>
          );
        })
      )}

      {isEditMode && ghost && (
        <div
          className="canvas-snap-ghost flex items-start justify-end p-1"
          style={{
            gridColumn: `${ghost.col} / span ${ghost.colSpan}`,
            gridRow: `${ghost.row} / span ${ghost.rowSpan}`,
          }}
        >
          {ghost.snapLabel && (
            <span className="text-[9px] font-mono bg-[var(--peri-surface-header)] border border-[var(--peri-accent)] px-1 text-[var(--peri-accent)]">
              {ghost.snapLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
