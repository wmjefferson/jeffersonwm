import { FontFamily, FontSize, Paragraph } from '../types';

export interface RebellionDocumentData {
  formatVersion: 1;
  exportedAt: string;
  source: string;
  formId?: string;
  formName?: string;
  fieldValues?: Record<string, string>;
  titles: string[];
  committedStandard: Paragraph[];
  committedSpecial: Paragraph[];
}

const VALID_FONT_SIZES: readonly FontSize[] = ['small', 'medium', 'large', 'xlarge'];
const VALID_FONT_FAMILIES: readonly FontFamily[] = ['serif', 'sans', 'mono', 'system'];

function normalizeFontSize(value: unknown): FontSize {
  if (typeof value !== 'string') return 'medium';
  const normalized = value.trim().toLowerCase();
  if (normalized === 'sm') return 'small';
  if (normalized === 'base') return 'medium';
  if (normalized === 'lg') return 'large';
  if (normalized === 'xl') return 'xlarge';
  return VALID_FONT_SIZES.includes(normalized as FontSize) ? (normalized as FontSize) : 'medium';
}

function normalizeFontFamily(value: unknown): FontFamily {
  if (typeof value !== 'string') return 'serif';
  const normalized = value.trim().toLowerCase();
  return VALID_FONT_FAMILIES.includes(normalized as FontFamily) ? (normalized as FontFamily) : 'serif';
}

function normalizeParagraph(raw: unknown, defaultSpecial = false): Paragraph | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<Paragraph>;
  const text = typeof candidate.text === 'string' ? candidate.text : '';
  if (!text.trim() && !candidate.file) return null;

  return {
    text,
    fontSize: normalizeFontSize(candidate.fontSize),
    fontFamily: normalizeFontFamily(candidate.fontFamily),
    isBold: Boolean(candidate.isBold),
    isItalic: Boolean(candidate.isItalic),
    isSpecial: typeof candidate.isSpecial === 'boolean' ? candidate.isSpecial : defaultSpecial,
  };
}

function normalizeFieldValues(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'string' && v.trim()) {
      result[k] = v;
    }
  }
  return result;
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  return rows;
}

export interface ExchangeContextMeta {
  formId?: string;
  formName?: string;
  fieldValues?: Record<string, string>;
}

export function serializeRebellionJson(
  titles: string[],
  committedStandard: Paragraph[],
  committedSpecial: Paragraph[],
  meta: ExchangeContextMeta = {},
): string {
  const payload: RebellionDocumentData = {
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    source: 'rebellion-web',
    formId: meta.formId,
    formName: meta.formName,
    fieldValues: meta.fieldValues,
    titles,
    committedStandard,
    committedSpecial,
  };
  return JSON.stringify(payload, null, 2);
}

export function serializeRebellionCsv(
  titles: string[],
  committedStandard: Paragraph[],
  committedSpecial: Paragraph[],
  meta: ExchangeContextMeta = {},
): string {
  const header = ['Stream', 'Order', 'Bold', 'Italic', 'FontFamily', 'FontSize', 'Text'];
  const rows: string[] = [header.join(',')];

  if (meta.formId || meta.formName) {
    rows.push(
      [
        escapeCsvCell('Form'),
        escapeCsvCell(0),
        escapeCsvCell(false),
        escapeCsvCell(false),
        escapeCsvCell('sans'),
        escapeCsvCell('small'),
        escapeCsvCell(`${meta.formId || ''}::${meta.formName || ''}`),
      ].join(','),
    );
  }

  if (meta.fieldValues) {
    let fieldOrder = 1;
    for (const [key, value] of Object.entries(meta.fieldValues)) {
      if (!value.trim()) continue;
      rows.push(
        [
          escapeCsvCell(`Field:${key}`),
          escapeCsvCell(fieldOrder++),
          escapeCsvCell(false),
          escapeCsvCell(false),
          escapeCsvCell('sans'),
          escapeCsvCell('small'),
          escapeCsvCell(value),
        ].join(','),
      );
    }
  }

  titles.forEach((title, idx) => {
    rows.push(
      [
        escapeCsvCell('Title'),
        escapeCsvCell(idx + 1),
        escapeCsvCell(true),
        escapeCsvCell(false),
        escapeCsvCell('sans'),
        escapeCsvCell('large'),
        escapeCsvCell(title),
      ].join(','),
    );
  });

  const appendStream = (streamName: 'Standard' | 'Highlighted', items: Paragraph[]) => {
    items.forEach((item, idx) => {
      const content = item.file ? `[File: ${item.file.name}] ${item.text}`.trim() : item.text;
      rows.push(
        [
          escapeCsvCell(streamName),
          escapeCsvCell(idx + 1),
          escapeCsvCell(item.isBold),
          escapeCsvCell(item.isItalic),
          escapeCsvCell(item.fontFamily),
          escapeCsvCell(item.fontSize),
          escapeCsvCell(content),
        ].join(','),
      );
    });
  };

  appendStream('Standard', committedStandard);
  appendStream('Highlighted', committedSpecial);

  return rows.join('\r\n');
}

function formatMarkdownParagraph(p: Paragraph): string {
  let content = p.file ? `[File: ${p.file.name}] ${p.text}`.trim() : p.text;
  if (p.isBold && p.isItalic) {
    content = `***${content}***`;
  } else if (p.isBold) {
    content = `**${content}**`;
  } else if (p.isItalic) {
    content = `*${content}*`;
  }
  return content;
}

export function serializeRebellionMarkdown(
  titles: string[],
  committedStandard: Paragraph[],
  committedSpecial: Paragraph[],
  meta: ExchangeContextMeta = {},
): string {
  const lines: string[] = [];

  titles.forEach((t) => {
    if (t.trim()) lines.push(`# ${t.trim()}`);
  });

  const populatedFields = meta.fieldValues
    ? Object.entries(meta.fieldValues).filter(([, val]) => val.trim().length > 0)
    : [];

  if (meta.formName || populatedFields.length > 0) {
    if (lines.length > 0) lines.push('');
    if (meta.formName) lines.push(`- **Form**: ${meta.formName}`);
    populatedFields.forEach(([key, val]) => {
      lines.push(`- **${key}**: ${val.trim()}`);
    });
  }

  if (committedStandard.length > 0) {
    if (lines.length > 0) lines.push('');
    lines.push('## Standard Text', '');
    committedStandard.forEach((p, idx) => {
      if (idx > 0) lines.push('');
      lines.push(formatMarkdownParagraph(p));
    });
  }

  if (committedSpecial.length > 0) {
    if (lines.length > 0) lines.push('');
    lines.push('## Highlighted Text', '');
    committedSpecial.forEach((p, idx) => {
      if (idx > 0) lines.push('');
      const formatted = formatMarkdownParagraph(p)
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n');
      lines.push(formatted);
    });
  }

  return lines.join('\n') + '\n';
}

export interface ParsedRebellionImport {
  formId?: string;
  fieldValues: Record<string, string>;
  titles: string[];
  committedStandard: Paragraph[];
  committedSpecial: Paragraph[];
}

export function parseRebellionJsonImport(rawText: string): ParsedRebellionImport {
  const parsed = JSON.parse(rawText) as Partial<RebellionDocumentData>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('JSON file must contain a Rebellion document object.');
  }

  const titles = Array.isArray(parsed.titles)
    ? parsed.titles.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 3)
    : [];
  const committedStandard = Array.isArray(parsed.committedStandard)
    ? parsed.committedStandard
        .map((item) => normalizeParagraph(item, false))
        .filter((item): item is Paragraph => item !== null)
    : [];
  const committedSpecial = Array.isArray(parsed.committedSpecial)
    ? parsed.committedSpecial
        .map((item) => normalizeParagraph(item, true))
        .filter((item): item is Paragraph => item !== null)
    : [];

  return {
    formId: typeof parsed.formId === 'string' ? parsed.formId : undefined,
    fieldValues: normalizeFieldValues(parsed.fieldValues),
    titles,
    committedStandard,
    committedSpecial,
  };
}

export function parseRebellionCsvImport(rawText: string): ParsedRebellionImport {
  const rows = parseCsvRows(rawText);
  if (rows.length < 2) {
    throw new Error('CSV file must include a header row and at least one data row.');
  }

  const header = rows[0].map((col) => col.trim().toLowerCase());
  const streamIdx = header.indexOf('stream');
  const textIdx = header.indexOf('text');
  const boldIdx = header.indexOf('bold');
  const italicIdx = header.indexOf('italic');
  const fontFamilyIdx = header.indexOf('fontfamily');
  const fontSizeIdx = header.indexOf('fontsize');

  if (textIdx === -1) {
    throw new Error('CSV file must include a "Text" column.');
  }

  let formId: string | undefined;
  const fieldValues: Record<string, string> = {};
  const titles: string[] = [];
  const committedStandard: Paragraph[] = [];
  const committedSpecial: Paragraph[] = [];

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row || row.every((cell) => cell.trim() === '')) continue;

    const rawStream = (streamIdx >= 0 ? row[streamIdx] : 'standard').trim();
    const stream = rawStream.toLowerCase();
    const text = row[textIdx] ?? '';
    if (!text.trim()) continue;

    if (stream === 'form') {
      const [parsedId] = text.split('::');
      if (parsedId && parsedId.trim()) formId = parsedId.trim();
      continue;
    }

    if (stream.startsWith('field:')) {
      const fieldKey = rawStream.slice(6).trim();
      if (fieldKey) fieldValues[fieldKey] = text.trim();
      continue;
    }

    if (stream === 'title') {
      if (titles.length < 3) titles.push(text.trim());
      continue;
    }

    const isSpecial = stream === 'highlighted' || stream === 'special';
    const paragraph = normalizeParagraph(
      {
        text,
        isBold: boldIdx >= 0 ? row[boldIdx].trim().toLowerCase() === 'true' : false,
        isItalic: italicIdx >= 0 ? row[italicIdx].trim().toLowerCase() === 'true' : false,
        fontFamily: fontFamilyIdx >= 0 ? row[fontFamilyIdx].trim().toLowerCase() : 'serif',
        fontSize: fontSizeIdx >= 0 ? row[fontSizeIdx].trim().toLowerCase() : 'medium',
        isSpecial,
      },
      isSpecial,
    );

    if (paragraph) {
      if (isSpecial) {
        committedSpecial.push(paragraph);
      } else {
        committedStandard.push(paragraph);
      }
    }
  }

  return { formId, fieldValues, titles, committedStandard, committedSpecial };
}

function parseMarkdownStyle(rawBlock: string): { text: string; isBold: boolean; isItalic: boolean } {
  const trimmed = rawBlock.trim();
  if (trimmed.startsWith('***') && trimmed.endsWith('***') && trimmed.length > 6) {
    return { text: trimmed.slice(3, -3).trim(), isBold: true, isItalic: true };
  }
  if (trimmed.startsWith('**') && trimmed.endsWith('**') && trimmed.length > 4) {
    return { text: trimmed.slice(2, -2).trim(), isBold: true, isItalic: false };
  }
  if (trimmed.startsWith('*') && trimmed.endsWith('*') && trimmed.length > 2) {
    return { text: trimmed.slice(1, -1).trim(), isBold: false, isItalic: true };
  }
  return { text: trimmed, isBold: false, isItalic: false };
}

export function parseRebellionMarkdownImport(rawText: string): ParsedRebellionImport {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const fieldValues: Record<string, string> = {};
  const titles: string[] = [];
  const committedStandard: Paragraph[] = [];
  const committedSpecial: Paragraph[] = [];

  let activeSection: 'standard' | 'special' = 'standard';
  let buffer: string[] = [];

  const flushBuffer = () => {
    const joined = buffer.join('\n').trim();
    buffer = [];
    if (!joined) return;

    const cleanText = activeSection === 'special'
      ? joined
          .split('\n')
          .map((line) => line.replace(/^>\s?/, ''))
          .join('\n')
          .trim()
      : joined;

    if (!cleanText) return;
    const styled = parseMarkdownStyle(cleanText);
    const paragraph: Paragraph = {
      text: styled.text,
      fontSize: 'medium',
      fontFamily: 'serif',
      isBold: styled.isBold,
      isItalic: styled.isItalic,
      isSpecial: activeSection === 'special',
    };

    if (activeSection === 'special') {
      committedSpecial.push(paragraph);
    } else {
      committedStandard.push(paragraph);
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('# ')) {
      flushBuffer();
      if (titles.length < 3) {
        titles.push(trimmed.slice(2).trim());
      }
      continue;
    }

    if (trimmed.startsWith('## ')) {
      flushBuffer();
      const heading = trimmed.slice(3).trim().toLowerCase();
      activeSection = heading.includes('highlight') || heading.includes('special') ? 'special' : 'standard';
      continue;
    }

    const metaMatch = trimmed.match(/^- \*\*([^*]+)\*\*:\s*(.+)$/);
    if (metaMatch && committedStandard.length === 0 && committedSpecial.length === 0 && buffer.length === 0) {
      const key = metaMatch[1].trim();
      const val = metaMatch[2].trim();
      if (key.toLowerCase() !== 'form' && val) {
        fieldValues[key] = val;
      }
      continue;
    }

    if (trimmed === '') {
      flushBuffer();
      continue;
    }

    buffer.push(line);
  }

  flushBuffer();
  return { fieldValues, titles, committedStandard, committedSpecial };
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
