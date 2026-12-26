import { CanvasItemConfig, RebellionFormTemplate, SavedWorksheet } from '../types';

export const CUSTOM_FORMS_STORAGE_KEY = 'rebellion_custom_forms_v1';
export const TEMPLATE_OVERRIDES_STORAGE_KEY = 'rebellion_template_overrides_v2';
export const SELECTED_FORM_STORAGE_KEY = 'rebellion_selected_form_id_v1';
export const SAVED_WORKSHEETS_STORAGE_KEY = 'rebellion_saved_worksheets_v1';

const STANDARD_WRITER_LAYOUT = (
  prefix: string,
  primaryLabel: string,
  secondaryLabel: string,
): CanvasItemConfig[] => [
  {
    id: `${prefix}-styling`,
    type: 'text-styling',
    label: 'Text Styling Toolbar',
    col: 1,
    row: 1,
    colSpan: 6,
    rowSpan: 2,
    framed: true,
  },
  {
    id: `${prefix}-writer`,
    type: 'writer-input',
    label: 'Note / Staging Writer',
    col: 1,
    row: 3,
    colSpan: 6,
    rowSpan: 3,
    framed: true,
  },
  {
    id: `${prefix}-staging`,
    type: 'staging-list',
    label: 'Staging Queue',
    col: 1,
    row: 6,
    colSpan: 6,
    rowSpan: 4,
    framed: true,
  },
  {
    id: `${prefix}-commit`,
    type: 'commit-action',
    label: 'Commit Controls',
    col: 1,
    row: 10,
    colSpan: 6,
    rowSpan: 1,
    commitMode: 'both',
    framed: false,
  },
  {
    id: `${prefix}-committed-std`,
    type: 'committed-standard',
    label: primaryLabel,
    col: 7,
    row: 1,
    colSpan: 6,
    rowSpan: 5,
    framed: true,
  },
  {
    id: `${prefix}-committed-sp`,
    type: 'committed-special',
    label: secondaryLabel,
    col: 7,
    row: 6,
    colSpan: 6,
    rowSpan: 4,
    framed: true,
    accent: true,
  },
  {
    id: `${prefix}-dbsheet`,
    type: 'db-sheet-btn',
    label: 'Send to DB Sheet',
    col: 7,
    row: 10,
    colSpan: 6,
    rowSpan: 1,
    framed: false,
  },
];

export const BUILTIN_FORM_TEMPLATES: RebellionFormTemplate[] = [
  {
    id: 'general-worksheet',
    name: 'General Worksheet',
    purpose: 'Composable general form combining text styling, staging, and commit streams.',
    defaultSheetTitle: 'General Worksheet',
    primaryStreamLabel: 'Standard Notes',
    secondaryStreamLabel: 'Highlighted Notes',
    inputPlaceholder: 'Write a worksheet block, paste files, or drag and drop...',
    defaultFontFamily: 'serif',
    defaultFontSize: 'small',
    defaultSpacing: 'short',
    defaultSplitRatio: 50,
    fields: [
      { id: 'category', label: 'Category', type: 'text', placeholder: 'e.g. Idea, Reference, Personal' },
      { id: 'entry_date', label: 'Date', type: 'date' },
      { id: 'source', label: 'Source / Context', type: 'text', placeholder: 'Book, conversation, URL...' },
      { id: 'tags', label: 'Tags', type: 'tags', placeholder: 'comma, separated, tags' },
    ],
    canvasItems: STANDARD_WRITER_LAYOUT('gen', 'Standard Notes', 'Highlighted Notes'),
  },
  {
    id: 'blank-template',
    name: 'Blank Template',
    purpose: 'Empty snap-to-grid workspace. Insert fields and components from the upper-right panel.',
    defaultSheetTitle: 'Blank Worksheet',
    primaryStreamLabel: 'Standard Notes',
    secondaryStreamLabel: 'Highlighted Notes',
    inputPlaceholder: 'Write a note block...',
    defaultFontFamily: 'sans',
    defaultFontSize: 'small',
    defaultSpacing: 'short',
    defaultSplitRatio: 50,
    fields: [
      { id: 'category', label: 'Sheet Category', type: 'text', placeholder: 'Overall sheet purpose' },
      { id: 'entry_date', label: 'Date', type: 'date' },
      { id: 'tags', label: 'Tags', type: 'tags', placeholder: 'form, draft' },
    ],
    canvasItems: [],
  },
  {
    id: 'project-build',
    name: 'Project / Dev Worksheet',
    purpose: 'Capture specs, build tasks, implementation notes, and blockers.',
    defaultSheetTitle: 'Project Build Worksheet',
    primaryStreamLabel: 'Specs & Tasks',
    secondaryStreamLabel: 'Blockers & Critical Notes',
    inputPlaceholder: 'Record a spec item, behavior rule, or bug note...',
    defaultFontFamily: 'sans',
    defaultFontSize: 'small',
    defaultSpacing: 'short',
    defaultSplitRatio: 50,
    fields: [
      { id: 'project', label: 'Project', type: 'text', placeholder: 'App or system name' },
      { id: 'area', label: 'Module / Area', type: 'text', placeholder: 'UI, Auth, DB, Export...' },
      { id: 'status', label: 'Status', type: 'select', options: ['Draft', 'Active', 'Blocked', 'Ready'] },
      { id: 'tags', label: 'Tags', type: 'tags', placeholder: 'phase-1, api, ui' },
    ],
    canvasItems: [
      {
        id: 'proj-feature',
        type: 'text-input',
        label: 'Feature / Ticket',
        col: 1,
        row: 1,
        colSpan: 6,
        rowSpan: 2,
        placeholder: 'Component or task name...',
        framed: true,
      },
      {
        id: 'proj-acceptance',
        type: 'textarea-input',
        label: 'Acceptance Notes',
        col: 7,
        row: 1,
        colSpan: 6,
        rowSpan: 2,
        placeholder: 'Expected behavior or edge cases...',
        framed: true,
      },
      {
        id: 'proj-send-staging',
        type: 'send-to-staging-btn',
        label: 'Send Fields to Staging',
        col: 1,
        row: 3,
        colSpan: 12,
        rowSpan: 1,
        framed: false,
      },
      ...STANDARD_WRITER_LAYOUT('proj', 'Specs & Tasks', 'Blockers & Critical Notes').map((item) => ({
        ...item,
        row: item.row + 3,
      })),
    ],
  },
  {
    id: 'research-dossier',
    name: 'Research & Source Dossier',
    purpose: 'Separate general observations from high-priority quotes and citations.',
    defaultSheetTitle: 'Research Dossier',
    primaryStreamLabel: 'Observations & Context',
    secondaryStreamLabel: 'Key Quotes & Citations',
    inputPlaceholder: 'Capture a finding, quote, or factual observation...',
    defaultFontFamily: 'serif',
    defaultFontSize: 'medium',
    defaultSpacing: 'medium',
    defaultSplitRatio: 48,
    fields: [
      { id: 'topic', label: 'Topic / Question', type: 'text', placeholder: 'Core subject or hypothesis' },
      { id: 'source', label: 'Primary Source', type: 'text', placeholder: 'Author, publication, or link' },
      {
        id: 'confidence',
        label: 'Verification',
        type: 'select',
        options: ['Primary Source', 'Verified', 'Needs Check', 'Speculative'],
      },
      { id: 'tags', label: 'Tags', type: 'tags', placeholder: 'citation, archive, follow-up' },
    ],
    canvasItems: STANDARD_WRITER_LAYOUT('res', 'Observations & Context', 'Key Quotes & Citations'),
  },
  {
    id: 'decision-brief',
    name: 'Decision & Action Brief',
    purpose: 'Compare background options on one side with locked decisions on the other.',
    defaultSheetTitle: 'Decision & Action Brief',
    primaryStreamLabel: 'Background & Options',
    secondaryStreamLabel: 'Final Decision & Actions',
    inputPlaceholder: 'Add context, tradeoffs, or a committed action step...',
    defaultFontFamily: 'sans',
    defaultFontSize: 'small',
    defaultSpacing: 'medium',
    defaultSplitRatio: 45,
    fields: [
      { id: 'owner', label: 'Owner', type: 'text', placeholder: 'Person or role responsible' },
      { id: 'priority', label: 'Priority', type: 'select', options: ['Normal', 'High', 'Urgent', 'Deferred'] },
      { id: 'due_date', label: 'Target Date', type: 'date' },
      { id: 'tags', label: 'Tags', type: 'tags', placeholder: 'decision, milestone, review' },
    ],
    canvasItems: STANDARD_WRITER_LAYOUT('dec', 'Background & Options', 'Final Decision & Actions'),
  },
  {
    id: 'daily-field-log',
    name: 'Daily Field Log',
    purpose: 'Chronological daily log keeping key takeaways separated from running notes.',
    defaultSheetTitle: 'Daily Field Log',
    primaryStreamLabel: 'Log Entries',
    secondaryStreamLabel: 'Key Takeaways',
    inputPlaceholder: 'Log an observation, timestamped note, or reflection...',
    defaultFontFamily: 'mono',
    defaultFontSize: 'small',
    defaultSpacing: 'short',
    defaultSplitRatio: 50,
    fields: [
      { id: 'entry_date', label: 'Log Date', type: 'date' },
      { id: 'machine', label: 'Location / Station', type: 'text', placeholder: 'Web, Win10, Win98, Desk...' },
      {
        id: 'context',
        label: 'Session Window',
        type: 'select',
        options: ['Morning', 'Afternoon', 'Evening', 'Late Night'],
      },
      { id: 'tags', label: 'Tags', type: 'tags', placeholder: 'journal, log, daily' },
    ],
    canvasItems: STANDARD_WRITER_LAYOUT('log', 'Log Entries', 'Key Takeaways'),
  },
];

export function loadCustomFormTemplates(): RebellionFormTemplate[] {
  try {
    const raw = localStorage.getItem(CUSTOM_FORMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is RebellionFormTemplate => Boolean(item && typeof item.id === 'string' && typeof item.name === 'string'))
      .map((item) => ({
        ...item,
        canvasItems: Array.isArray(item.canvasItems) ? item.canvasItems : [],
        fields: Array.isArray(item.fields) ? item.fields : [],
        isCustom: true,
      }));
  } catch {
    return [];
  }
}

export function saveCustomFormTemplates(forms: RebellionFormTemplate[]) {
  try {
    localStorage.setItem(CUSTOM_FORMS_STORAGE_KEY, JSON.stringify(forms));
  } catch {
    // ignore
  }
}

export function loadTemplateOverrides(): Record<string, RebellionFormTemplate> {
  try {
    const raw = localStorage.getItem(TEMPLATE_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, RebellionFormTemplate>;
  } catch {
    return {};
  }
}

export function saveTemplateOverrides(overrides: Record<string, RebellionFormTemplate>) {
  try {
    localStorage.setItem(TEMPLATE_OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // ignore
  }
}

export function loadSelectedFormId(): string {
  try {
    const saved = localStorage.getItem(SELECTED_FORM_STORAGE_KEY);
    if (saved) return saved;
  } catch {
    // ignore
  }
  return BUILTIN_FORM_TEMPLATES[0].id;
}

export function saveSelectedFormId(formId: string) {
  try {
    localStorage.setItem(SELECTED_FORM_STORAGE_KEY, formId);
  } catch {
    // ignore
  }
}

export function loadSavedWorksheets(): SavedWorksheet[] {
  try {
    const raw = localStorage.getItem(SAVED_WORKSHEETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedWorksheet =>
        Boolean(item && typeof item.id === 'string' && Array.isArray(item.pages) && item.pages.length > 0),
    );
  } catch {
    return [];
  }
}

export function saveSavedWorksheets(worksheets: SavedWorksheet[]) {
  try {
    localStorage.setItem(SAVED_WORKSHEETS_STORAGE_KEY, JSON.stringify(worksheets));
  } catch {
    // ignore
  }
}

export function isDefaultFormTitle(title: string, allForms: RebellionFormTemplate[]): boolean {
  const normalized = title.trim();
  if (!normalized || normalized === 'Exploring the Digital Void') return true;
  return allForms.some((f) => f.defaultSheetTitle.trim() === normalized);
}

export function findNextOpenGridPosition(
  items: CanvasItemConfig[],
  colSpan: number,
  rowSpan: number,
): { col: number; row: number } {
  const safeColSpan = Math.min(12, Math.max(1, colSpan));
  const safeRowSpan = Math.max(1, rowSpan);

  for (let r = 1; r <= 60; r += 1) {
    for (let c = 1; c <= 13 - safeColSpan; c += 1) {
      const overlaps = items.some((existing) => {
        const eRight = existing.col + existing.colSpan;
        const eBottom = existing.row + existing.rowSpan;
        const cRight = c + safeColSpan;
        const rBottom = r + safeRowSpan;
        return c < eRight && cRight > existing.col && r < eBottom && rBottom > existing.row;
      });
      if (!overlaps) {
        return { col: c, row: r };
      }
    }
  }
  const maxBottom = items.reduce((acc, item) => Math.max(acc, item.row + item.rowSpan), 1);
  return { col: 1, row: maxBottom };
}
