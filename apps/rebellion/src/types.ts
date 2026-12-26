export type Spacing = 'short' | 'medium' | 'wide';
export type FontSize = 'small' | 'medium' | 'large' | 'xlarge';
export type FontFamily = 'serif' | 'sans' | 'mono' | 'system';
export type InputDirection = 'top' | 'bottom';
export type ThemeMode = 'dark' | 'light';
export type FormFieldType = 'text' | 'date' | 'select' | 'tags';

export type CanvasItemType =
  | 'text-input'
  | 'textarea-input'
  | 'number-input'
  | 'date-input'
  | 'select-input'
  | 'checkbox-input'
  | 'tags-input'
  | 'heading-block'
  | 'text-styling'
  | 'writer-input'
  | 'staging-list'
  | 'commit-action'
  | 'committed-standard'
  | 'committed-special'
  | 'send-to-staging-btn'
  | 'db-sheet-btn';

export interface CanvasItemConfig {
  id: string;
  type: CanvasItemType;
  label: string;
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
  placeholder?: string;
  defaultValue?: string;
  options?: string[];
  sendAsSpecial?: boolean;
  required?: boolean;
  framed?: boolean;
  accent?: boolean;
  fontFamily?: FontFamily;
  fontSize?: FontSize;
  commitMode?: 'both' | 'standard' | 'special';
}

export interface RebellionFormField {
  id: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  options?: string[];
  required?: boolean;
}

export interface RebellionFormTemplate {
  id: string;
  name: string;
  purpose: string;
  defaultSheetTitle: string;
  primaryStreamLabel: string;
  secondaryStreamLabel: string;
  inputPlaceholder: string;
  defaultFontFamily: FontFamily;
  defaultFontSize: FontSize;
  defaultSpacing: Spacing;
  defaultSplitRatio: number;
  fields: RebellionFormField[];
  canvasItems: CanvasItemConfig[];
  isCustom?: boolean;
}

export interface WorksheetPage {
  id: string;
  name: string;
  canvasValues: Record<string, string | boolean>;
  stagedParagraphs: Paragraph[];
  committedStandard: Paragraph[];
  committedSpecial: Paragraph[];
}

export interface SavedWorksheet {
  id: string;
  titles: string[];
  formId: string;
  formName: string;
  fieldValues: Record<string, string>;
  pages: WorksheetPage[];
  activePageId: string;
  updatedAt: string;
}

export type RebellionRole = 'owner' | 'admin' | 'user' | 'visitor';

export interface RebellionPermissions {
  canAccessApp: boolean;
  canWriteEntries: boolean;
  canImportExport: boolean;
  canManageForms: boolean;
  canManageAll: boolean;
}

export interface Paragraph {
  text: string;
  isSpecial: boolean;
  fontSize: FontSize;
  fontFamily: FontFamily;
  isBold: boolean;
  isItalic: boolean;
  file?: {
    name: string;
    type: string;
    url: string;
    isImage: boolean;
  };
}

export interface AuthUser {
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

export interface AuthStatusResponse {
  ok: boolean;
  provider: 'central';
  authBaseUrl: string;
  requireAuth: boolean;
  requiredAppMembership: string | null;
  user: AuthUser | null;
  hasAccess: boolean;
  role: RebellionRole;
  permissions: RebellionPermissions;
}
