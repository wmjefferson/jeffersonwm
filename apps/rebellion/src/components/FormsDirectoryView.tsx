import React from 'react';
import {
  Copy,
  FilePlus2,
  FileSpreadsheet,
  FolderOpen,
  Layers,
  RotateCcw,
  Sliders,
  Trash2,
} from 'lucide-react';
import { RebellionFormTemplate, SavedWorksheet } from '../types';

interface FormsDirectoryViewProps {
  allForms: RebellionFormTemplate[];
  builtinIds: string[];
  overriddenIds: string[];
  activeFormId: string;
  savedWorksheets: SavedWorksheet[];
  activeSaveId: string | null;
  canManageForms: boolean;
  onOpenFormInEditor: (formId: string, openTemplateEditor?: boolean) => void;
  onCreateBlankTemplate: () => void;
  onDuplicateTemplate: (formId: string) => void;
  onResetBuiltinTemplate: (formId: string) => void;
  onDeleteCustomForm: (formId: string) => void;
  onLoadSave: (saveId: string, targetView?: 'editor' | 'sheet') => void;
  onDeleteSave: (saveId: string) => void;
}

function formatSavedTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export default function FormsDirectoryView({
  allForms,
  builtinIds,
  overriddenIds,
  activeFormId,
  savedWorksheets,
  activeSaveId,
  canManageForms,
  onOpenFormInEditor,
  onCreateBlankTemplate,
  onDuplicateTemplate,
  onResetBuiltinTemplate,
  onDeleteCustomForm,
  onLoadSave,
  onDeleteSave,
}: FormsDirectoryViewProps) {
  return (
    <main className="shell-frame flex-1 py-6 px-4 flex flex-col gap-6 min-h-0 overflow-y-auto custom-scrollbar">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--peri-border)] pb-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <Layers className="w-4 h-4 text-[var(--peri-accent)] shrink-0" />
          <div>
            <h1 className="font-sans text-lg font-bold uppercase tracking-tight text-[var(--peri-text)] m-0">
              Forms &amp; Saved Worksheets
            </h1>
            <p className="font-sans text-xs text-[var(--peri-text-muted)] m-0 mt-0.5">
              Choose an available form template or reopen a previously saved worksheet.
            </p>
          </div>
        </div>

        {canManageForms && (
          <button
            type="button"
            onClick={onCreateBlankTemplate}
            className="peri-button peri-button--primary"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>New Blank Template</span>
          </button>
        )}
      </div>

      {/* Section 1: Available Forms */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-sans text-xs font-bold uppercase tracking-widest text-[var(--peri-text-muted)] m-0">
            Available Forms ({allForms.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {allForms.map((form) => {
            const isBuiltin = builtinIds.includes(form.id);
            const isOverridden = overriddenIds.includes(form.id);
            const isCurrent = form.id === activeFormId;

            return (
              <div
                key={form.id}
                className={`peri-surface p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                  isCurrent ? 'border-[var(--peri-border-hover)]' : ''
                }`}
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-sans text-sm font-bold text-[var(--peri-text)] m-0">
                      {form.name}
                    </h3>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 border border-[var(--peri-border)] text-[var(--peri-text-muted)]">
                        {isBuiltin ? 'Built-in' : 'Custom'}
                      </span>
                      {isCurrent && (
                        <span
                          className="text-[9px] font-mono uppercase px-1.5 py-0.5 border"
                          style={{
                            borderColor: 'var(--highlight-border)',
                            color: 'var(--highlight-text)',
                            backgroundColor: 'var(--highlight-bg)',
                          }}
                        >
                          Selected
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="font-sans text-xs text-[var(--peri-text-muted)] m-0 leading-relaxed">
                    {form.purpose}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] font-mono text-[var(--peri-text-muted)]">
                    <span>{form.canvasItems.length} grid item(s)</span>
                    <span>•</span>
                    <span>{form.fields.length} metadata field(s)</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--peri-border)]">
                  <button
                    type="button"
                    onClick={() => onOpenFormInEditor(form.id, false)}
                    className="peri-button peri-button--primary min-h-[26px] px-2.5 text-[10px]"
                  >
                    <FolderOpen className="w-3 h-3" />
                    <span>Open in Editor</span>
                  </button>

                  {canManageForms && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenFormInEditor(form.id, true)}
                        className="peri-button min-h-[26px] px-2 text-[10px]"
                        title="Open in Editor with Template Editor open"
                      >
                        <Sliders className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateTemplate(form.id)}
                        className="peri-button min-h-[26px] px-2 text-[10px]"
                        title="Duplicate this template"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      {!isBuiltin ? (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomForm(form.id)}
                          className="peri-button peri-button--danger min-h-[26px] px-2 text-[10px]"
                          title="Delete custom template"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      ) : isOverridden ? (
                        <button
                          type="button"
                          onClick={() => onResetBuiltinTemplate(form.id)}
                          className="peri-button min-h-[26px] px-2 text-[10px]"
                          title="Reset built-in template edits"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      ) : null}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Previous Saves */}
      <section className="flex flex-col gap-3 pb-4">
        <div className="flex items-center justify-between">
          <h2 className="font-sans text-xs font-bold uppercase tracking-widest text-[var(--peri-text-muted)] m-0">
            Previous Saves ({savedWorksheets.length})
          </h2>
        </div>

        {savedWorksheets.length === 0 ? (
          <div className="peri-surface p-6 border border-dashed border-[var(--peri-border)] text-center">
            <p className="font-sans text-xs text-[var(--peri-text-muted)] m-0">
              No saved worksheets yet. Open a form in the <strong>Editor</strong> and click <strong>Save</strong> to store a snapshot here.
            </p>
          </div>
        ) : (
          <div className="worksheet-band divide-y divide-[var(--peri-border)]">
            {savedWorksheets.map((save) => {
              const totalCommitted = save.pages.reduce(
                (sum, page) => sum + page.committedStandard.length + page.committedSpecial.length,
                0,
              );
              const totalStaged = save.pages.reduce(
                (sum, page) => sum + page.stagedParagraphs.length,
                0,
              );
              const isLoaded = save.id === activeSaveId;

              return (
                <div
                  key={save.id}
                  className="p-3 flex flex-wrap items-center justify-between gap-3 hover:bg-[var(--peri-surface-header)] transition-colors"
                >
                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-sans text-sm font-bold text-[var(--peri-text)] truncate">
                        {save.titles[0] || 'Untitled Worksheet'}
                      </span>
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 border border-[var(--peri-border)] text-[var(--peri-text-muted)]">
                        {save.formName}
                      </span>
                      {isLoaded && (
                        <span
                          className="text-[9px] font-mono uppercase px-1.5 py-0.5 border"
                          style={{
                            borderColor: 'var(--highlight-border)',
                            color: 'var(--highlight-text)',
                            backgroundColor: 'var(--highlight-bg)',
                          }}
                        >
                          Open
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[var(--peri-text-muted)]">
                      <span>{save.pages.length} page{save.pages.length === 1 ? '' : 's'}</span>
                      <span>•</span>
                      <span>{totalCommitted} committed</span>
                      <span>•</span>
                      <span>{totalStaged} staged</span>
                      <span>•</span>
                      <span>Updated {formatSavedTime(save.updatedAt)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLoadSave(save.id, 'editor')}
                      className="peri-button peri-button--primary min-h-[26px] px-2.5 text-[10px]"
                    >
                      <FolderOpen className="w-3 h-3" />
                      <span>Open in Editor</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onLoadSave(save.id, 'sheet')}
                      disabled={totalCommitted === 0}
                      className="peri-button min-h-[26px] px-2.5 text-[10px]"
                      title={totalCommitted > 0 ? 'Open saved entries in DB Sheet' : 'No committed entries in this save'}
                    >
                      <FileSpreadsheet className="w-3 h-3" />
                      <span>DB Sheet</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSave(save.id)}
                      className="peri-button peri-button--danger min-h-[26px] px-2 text-[10px]"
                      title="Delete saved worksheet"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
