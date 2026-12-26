import React, { useEffect, useState } from 'react';
import {
  Copy,
  FilePlus2,
  Plus,
  RotateCcw,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import {
  CanvasItemConfig,
  CanvasItemType,
  FontFamily,
  FontSize,
  FormFieldType,
  RebellionFormField,
  RebellionFormTemplate,
} from '../types';

export interface PalettePreset {
  type: CanvasItemType;
  label: string;
  defaultLabel: string;
  colSpan: number;
  rowSpan: number;
  framed?: boolean;
  accent?: boolean;
  category: 'input' | 'component';
}

export const CANVAS_PALETTE_PRESETS: PalettePreset[] = [
  { type: 'text-input', label: 'Text Field', defaultLabel: 'Text Field', colSpan: 4, rowSpan: 2, framed: true, category: 'input' },
  { type: 'textarea-input', label: 'Text Area', defaultLabel: 'Notes / Long Text', colSpan: 6, rowSpan: 3, framed: true, category: 'input' },
  { type: 'number-input', label: 'Number', defaultLabel: 'Quantity / Score', colSpan: 3, rowSpan: 2, framed: true, category: 'input' },
  { type: 'date-input', label: 'Date', defaultLabel: 'Date', colSpan: 3, rowSpan: 2, framed: true, category: 'input' },
  { type: 'select-input', label: 'Dropdown', defaultLabel: 'Status / Choice', colSpan: 4, rowSpan: 2, framed: true, category: 'input' },
  { type: 'checkbox-input', label: 'Checkbox', defaultLabel: 'Confirmed', colSpan: 3, rowSpan: 2, framed: true, category: 'input' },
  { type: 'tags-input', label: 'Tags', defaultLabel: 'Tags', colSpan: 4, rowSpan: 2, framed: true, category: 'input' },
  { type: 'heading-block', label: 'Heading', defaultLabel: 'Section Title', colSpan: 12, rowSpan: 1, framed: false, category: 'input' },
  { type: 'text-styling', label: 'Text Styling', defaultLabel: 'Text Styling Toolbar', colSpan: 6, rowSpan: 2, framed: true, category: 'component' },
  { type: 'writer-input', label: 'Writer Input', defaultLabel: 'Note / Staging Writer', colSpan: 6, rowSpan: 3, framed: true, category: 'component' },
  { type: 'staging-list', label: 'Staging Queue', defaultLabel: 'Staging Queue', colSpan: 6, rowSpan: 4, framed: true, category: 'component' },
  { type: 'commit-action', label: 'Commit / Special', defaultLabel: 'Commit Controls', colSpan: 6, rowSpan: 1, framed: false, category: 'component' },
  { type: 'committed-standard', label: 'Standard Stream', defaultLabel: 'Standard Notes', colSpan: 6, rowSpan: 4, framed: true, category: 'component' },
  { type: 'committed-special', label: 'Special Stream', defaultLabel: 'Highlighted Notes', colSpan: 6, rowSpan: 4, framed: true, accent: true, category: 'component' },
  { type: 'send-to-staging-btn', label: 'Send to Staging', defaultLabel: 'Send Page to Staging', colSpan: 4, rowSpan: 1, framed: false, category: 'component' },
  { type: 'db-sheet-btn', label: 'DB Sheet Button', defaultLabel: 'Send to DB Sheet', colSpan: 4, rowSpan: 1, framed: false, category: 'component' },
];

interface TemplateEditPanelProps {
  template: RebellionFormTemplate;
  isBuiltin: boolean;
  selectedItem: CanvasItemConfig | null;
  onClose: () => void;
  onAddPreset: (preset: PalettePreset) => void;
  onUpdateItem: (id: string, patch: Partial<CanvasItemConfig>) => void;
  onDuplicateItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onUpdateTemplateMeta: (patch: Partial<RebellionFormTemplate>) => void;
  onClearCanvas: () => void;
  onCreateBlankTemplate: () => void;
  onDuplicateTemplate: () => void;
  onResetBuiltinTemplate: () => void;
  onDeleteCustomTemplate: () => void;
}

export default function TemplateEditPanel({
  template,
  isBuiltin,
  selectedItem,
  onClose,
  onAddPreset,
  onUpdateItem,
  onDuplicateItem,
  onDeleteItem,
  onUpdateTemplateMeta,
  onClearCanvas,
  onCreateBlankTemplate,
  onDuplicateTemplate,
  onResetBuiltinTemplate,
  onDeleteCustomTemplate,
}: TemplateEditPanelProps) {
  const [tab, setTab] = useState<'insert' | 'inspect' | 'form'>('insert');

  useEffect(() => {
    if (selectedItem) {
      setTab('inspect');
    }
  }, [selectedItem?.id]);

  const inputPresets = CANVAS_PALETTE_PRESETS.filter((p) => p.category === 'input');
  const componentPresets = CANVAS_PALETTE_PRESETS.filter((p) => p.category === 'component');

  const isFieldConfig = selectedItem
    ? [
        'text-input',
        'textarea-input',
        'number-input',
        'date-input',
        'select-input',
        'checkbox-input',
        'tags-input',
        'heading-block',
      ].includes(selectedItem.type)
    : false;

  const updateMetaField = (idx: number, patch: Partial<RebellionFormField>) => {
    const next = [...template.fields];
    next[idx] = { ...next[idx], ...patch };
    onUpdateTemplateMeta({ fields: next });
  };

  return (
    <aside
      className="w-full lg:w-[350px] shrink-0 worksheet-band flex flex-col max-h-full overflow-hidden no-print"
      aria-label="Template Edit Panel"
    >
      {/* Header */}
      <div className="worksheet-band__bar px-3 py-2 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sliders className="w-3.5 h-3.5 text-[var(--peri-accent)] shrink-0" />
          <span className="font-sans text-xs font-bold uppercase tracking-wider text-[var(--peri-text)] truncate">
            Template Editor
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onCreateBlankTemplate}
            className="peri-pill-btn"
            title="Create new blank template"
          >
            <FilePlus2 className="w-3 h-3" />
            <span>New</span>
          </button>
          <button
            type="button"
            onClick={onDuplicateTemplate}
            className="peri-pill-btn"
            title="Duplicate active template"
          >
            <Copy className="w-3 h-3" />
          </button>
          {isBuiltin ? (
            <button
              type="button"
              onClick={onResetBuiltinTemplate}
              className="peri-pill-btn"
              title="Reset built-in template to default"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onDeleteCustomTemplate}
              className="peri-pill-btn text-[var(--peri-danger)]"
              title="Delete custom template"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[var(--peri-text-muted)] hover:text-[var(--peri-text)] cursor-pointer"
            title="Close Template Editor"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="px-3 py-1.5 border-b border-[var(--peri-border)] bg-[var(--peri-surface)] flex items-center justify-between gap-2 shrink-0">
        <div className="peri-control-group">
          <button
            type="button"
            onClick={() => setTab('insert')}
            className={`peri-pill-btn ${tab === 'insert' ? 'is-active' : ''}`}
          >
            Insert
          </button>
          <button
            type="button"
            onClick={() => setTab('inspect')}
            className={`peri-pill-btn ${tab === 'inspect' ? 'is-active' : ''}`}
          >
            Inspect{selectedItem ? ' •' : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('form')}
            className={`peri-pill-btn ${tab === 'form' ? 'is-active' : ''}`}
          >
            Form &amp; Band
          </button>
        </div>

        <button
          type="button"
          onClick={onClearCanvas}
          className="text-[10px] font-sans uppercase tracking-wider text-[var(--peri-danger)] opacity-80 hover:opacity-100 cursor-pointer"
          title="Remove all blocks from canvas"
        >
          Clear Grid
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-3 flex flex-col gap-4">
        {tab === 'insert' && (
          <>
            <p className="text-[11px] font-sans text-[var(--peri-text-muted)] m-0 leading-snug">
              Click to add or drag straight onto any grid cell. Drag headers or corners on the canvas to snap &amp; resize.
            </p>

            <div>
              <div className="worksheet-cell__label mb-1.5">Fields &amp; Text Inputs</div>
              <div className="grid grid-cols-2 gap-1.5">
                {inputPresets.map((preset) => (
                  <button
                    key={preset.type}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/x-rebellion-component', preset.type);
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    onClick={() => onAddPreset(preset)}
                    className="peri-button justify-start text-[10px] px-2 min-h-[30px] normal-case tracking-normal font-semibold"
                    title={`Click or drag to place ${preset.label} (${preset.colSpan}×${preset.rowSpan})`}
                  >
                    <Plus className="w-3 h-3 shrink-0 text-[var(--peri-accent)]" />
                    <span className="truncate">{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="worksheet-cell__label mb-1.5">Rebellion Components</div>
              <div className="grid grid-cols-2 gap-1.5">
                {componentPresets.map((preset) => (
                  <button
                    key={preset.type}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/x-rebellion-component', preset.type);
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    onClick={() => onAddPreset(preset)}
                    className="peri-button justify-start text-[10px] px-2 min-h-[30px] normal-case tracking-normal font-semibold"
                    title={`Click or drag to place ${preset.label} (${preset.colSpan}×${preset.rowSpan})`}
                  >
                    <Plus className="w-3 h-3 shrink-0 text-[var(--highlight-text)]" />
                    <span className="truncate">{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'inspect' && (
          selectedItem ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--peri-border)]">
                <span className="font-mono text-[11px] uppercase text-[var(--peri-accent)]">
                  {selectedItem.type}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onDuplicateItem(selectedItem.id)}
                    className="peri-pill-btn"
                    title="Duplicate element"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Duplicate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(selectedItem.id)}
                    className="peri-pill-btn text-[var(--peri-danger)]"
                    title="Remove element"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <label className="flex flex-col gap-1">
                <span className="worksheet-cell__label">Label / Title</span>
                <input
                  type="text"
                  className="peri-input"
                  value={selectedItem.label}
                  onChange={(e) => onUpdateItem(selectedItem.id, { label: e.target.value })}
                />
              </label>

              {isFieldConfig && selectedItem.type !== 'heading-block' && selectedItem.type !== 'checkbox-input' && (
                <label className="flex flex-col gap-1">
                  <span className="worksheet-cell__label">Placeholder</span>
                  <input
                    type="text"
                    className="peri-input"
                    value={selectedItem.placeholder || ''}
                    onChange={(e) => onUpdateItem(selectedItem.id, { placeholder: e.target.value })}
                  />
                </label>
              )}

              {selectedItem.type === 'select-input' && (
                <label className="flex flex-col gap-1">
                  <span className="worksheet-cell__label">Dropdown Options (comma separated)</span>
                  <input
                    type="text"
                    className="peri-input"
                    value={(selectedItem.options || []).join(', ')}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, {
                        options: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </label>
              )}

              {selectedItem.type === 'commit-action' && (
                <label className="flex flex-col gap-1">
                  <span className="worksheet-cell__label">Commit Buttons</span>
                  <select
                    className="peri-select"
                    value={selectedItem.commitMode || 'both'}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, {
                        commitMode: e.target.value as 'both' | 'standard' | 'special',
                      })
                    }
                  >
                    <option value="both">Commit + Special Commit</option>
                    <option value="standard">Commit (Standard Only)</option>
                    <option value="special">Special Commit Only</option>
                  </select>
                </label>
              )}

              <div className="grid grid-cols-4 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="worksheet-cell__label">Col</span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    className="peri-input"
                    value={selectedItem.col}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, {
                        col: Math.max(1, Math.min(13 - selectedItem.colSpan, Number(e.target.value) || 1)),
                      })
                    }
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="worksheet-cell__label">Row</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    className="peri-input"
                    value={selectedItem.row}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, {
                        row: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="worksheet-cell__label">W (Cols)</span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    className="peri-input"
                    value={selectedItem.colSpan}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, {
                        colSpan: Math.max(1, Math.min(13 - selectedItem.col, Number(e.target.value) || 1)),
                      })
                    }
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="worksheet-cell__label">H (Rows)</span>
                  <input
                    type="number"
                    min={1}
                    max={14}
                    className="peri-input"
                    value={selectedItem.rowSpan}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, {
                        rowSpan: Math.max(1, Math.min(14, Number(e.target.value) || 1)),
                      })
                    }
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="worksheet-cell__label">Font</span>
                  <select
                    className="peri-select"
                    value={selectedItem.fontFamily || 'sans'}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, { fontFamily: e.target.value as FontFamily })
                    }
                  >
                    <option value="sans">Sans</option>
                    <option value="serif">Serif</option>
                    <option value="mono">Mono</option>
                    <option value="system">System</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="worksheet-cell__label">Size</span>
                  <select
                    className="peri-select"
                    value={selectedItem.fontSize || 'medium'}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, { fontSize: e.target.value as FontSize })
                    }
                  >
                    <option value="small">Small</option>
                    <option value="medium">Medium</option>
                    <option value="large">Large</option>
                    <option value="xlarge">XL</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-col gap-1.5 pt-1 text-xs font-sans text-[var(--peri-text)]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedItem.framed !== false}
                    onChange={(e) => onUpdateItem(selectedItem.id, { framed: e.target.checked })}
                  />
                  <span>Show border container</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(selectedItem.accent)}
                    onChange={(e) => onUpdateItem(selectedItem.id, { accent: e.target.checked })}
                  />
                  <span>Highlight accent surface</span>
                </label>
                {isFieldConfig && selectedItem.type !== 'heading-block' && (
                  <>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedItem.sendAsSpecial)}
                        onChange={(e) =>
                          onUpdateItem(selectedItem.id, { sendAsSpecial: e.target.checked })
                        }
                      />
                      <span>Send to Staging as Highlighted / Special</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedItem.required)}
                        onChange={(e) => onUpdateItem(selectedItem.id, { required: e.target.checked })}
                      />
                      <span>Mark required</span>
                    </label>
                  </>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs font-sans text-[var(--peri-text-muted)] m-0 leading-relaxed">
              Click any field or component on the canvas to customize its label, input options, styling, or snap grid position.
            </p>
          )
        )}

        {tab === 'form' && (
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="worksheet-cell__label">Template Title</span>
              <input
                type="text"
                className="peri-input"
                value={template.name}
                onChange={(e) => onUpdateTemplateMeta({ name: e.target.value })}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="worksheet-cell__label">Purpose</span>
              <input
                type="text"
                className="peri-input"
                value={template.purpose}
                onChange={(e) => onUpdateTemplateMeta({ purpose: e.target.value })}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="worksheet-cell__label">Default Sheet Title</span>
              <input
                type="text"
                className="peri-input"
                value={template.defaultSheetTitle}
                onChange={(e) => onUpdateTemplateMeta({ defaultSheetTitle: e.target.value })}
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className="worksheet-cell__label">Primary Label</span>
                <input
                  type="text"
                  className="peri-input"
                  value={template.primaryStreamLabel}
                  onChange={(e) => onUpdateTemplateMeta({ primaryStreamLabel: e.target.value })}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="worksheet-cell__label">Special Label</span>
                <input
                  type="text"
                  className="peri-input"
                  value={template.secondaryStreamLabel}
                  onChange={(e) => onUpdateTemplateMeta({ secondaryStreamLabel: e.target.value })}
                />
              </label>
            </div>

            <div className="border-t border-[var(--peri-border)] pt-2.5 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="worksheet-cell__label">Worksheet Band Metadata ({template.fields.length})</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateTemplateMeta({
                      fields: [
                        ...template.fields,
                        { id: `meta_${Date.now().toString(36)}`, label: 'Metadata', type: 'text', placeholder: '' },
                      ],
                    })
                  }
                  className="peri-pill-btn"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add</span>
                </button>
              </div>
              {template.fields.map((field, idx) => (
                <div key={field.id} className="grid grid-cols-12 gap-1 items-center">
                  <input
                    type="text"
                    className="peri-input col-span-6"
                    value={field.label}
                    onChange={(e) => updateMetaField(idx, { label: e.target.value })}
                  />
                  <select
                    className="peri-select col-span-4"
                    value={field.type}
                    onChange={(e) => updateMetaField(idx, { type: e.target.value as FormFieldType })}
                  >
                    <option value="text">Text</option>
                    <option value="date">Date</option>
                    <option value="select">Select</option>
                    <option value="tags">Tags</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTemplateMeta({
                        fields: template.fields.filter((_, i) => i !== idx),
                      })
                    }
                    className="peri-pill-btn col-span-2 justify-center text-[var(--peri-danger)]"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
