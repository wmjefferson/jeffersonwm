// Reviewed historical evidence. No session transcripts or account data are shipped.
export const fields = ['application', 'model', 'version', 'thinking'] as const;
type Field = typeof fields[number];
type Credit = Partial<Record<Field, string[]>>;
export type CreditBadge = { field: Field; value: string };
export type History = { key: string; badges: CreditBadge[] };

// Reviewed AI labels only. Keep separate from per-comment evidence.
const ticketLabels: Record<string, Credit> = {
  "wmjefferson/jeffersonwm#38": {"model":["Gemini"]},
  "wmjefferson/jeffersonwm#39": {"application":["Google AI Studio"]},
  "wmjefferson/jeffersonwm#45": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#46": {"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#47": {"application":["Google AI Studio","Codex"]},
  "wmjefferson/jeffersonwm#48": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#49": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#50": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#51": {"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#52": {"model":["Gemini"],"application":["Codex"]},
  "wmjefferson/jeffersonwm#53": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#54": {"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#55": {"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#56": {"application":["Antigravity","Codex"]},
  "wmjefferson/jeffersonwm#57": {"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#58": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#59": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#60": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#61": {"application":["Codex"],"model":["Reve"]},
  "wmjefferson/jeffersonwm#62": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#63": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#64": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#65": {"application":["Google AI Studio","Codex"]},
  "wmjefferson/jeffersonwm#66": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#67": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#68": {"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#69": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#70": {"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#72": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#73": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#74": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#76": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#77": {"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#78": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#79": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#80": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#81": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#82": {"application":["Antigravity","Codex"]},
  "wmjefferson/jeffersonwm#84": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#85": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#86": {"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#87": {"model":["Gemini"],"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#88": {"application":["Antigravity"],"model":["Claude"]},
  "wmjefferson/jeffersonwm#89": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#90": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#92": {"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#93": {"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#94": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#95": {"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#96": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#98": {"application":["Codex"]},
};

const ticketNotes: Record<string, Credit> = {
  "wmjefferson/auth-jeffersonwm#1": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High","Medium"]},
  "wmjefferson/auth-jeffersonwm#2": {"application":["Codex"]},
  "wmjefferson/clionidae#1": {"application":["Antigravity"],"model":["Gemini 3.8 Flash"]},
  "wmjefferson/clionidae-legacy#1": {"application":["Codex"]},
  "wmjefferson/clionidae-legacy#2": {"application":["Codex"]},
  "wmjefferson/clionidae-legacy#3": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["High"]},
  "wmjefferson/dookydetective#4": {"application":["Antigravity"],"model":["Gemini 3.7 Flash"],"thinking":["Medium"]},
  "wmjefferson/jeffershizzle#1": {"application":["Antigravity","Codex"]},
  "wmjefferson/jeffershizzle#9": {"application":["Antigravity"],"model":["Gemini 3.7 Flash"],"thinking":["High"]},
  "wmjefferson/jeffersonwm#10": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["Medium","High"]},
  "wmjefferson/jeffersonwm#16": {"application":["Antigravity","Codex"]},
  "wmjefferson/jeffersonwm#18": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#22": {"application":["Codex"]},
  "wmjefferson/jeffersonwm#26": {"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#50": {"application":["Codex"],"model":["GPT-5.4","GPT-5.5"],"thinking":["High","Medium"]},
  "wmjefferson/jeffersonwm#51": {"application":["Antigravity"],"model":["Gemini 3.8 Flash"],"thinking":["High"]},
  "wmjefferson/jeffersonwm#54": {"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#55": {"application":["Antigravity"]},
  "wmjefferson/jeffersonwm#66": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["High"]},
  "wmjefferson/jeffersonwm#7": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["Medium"]},
  "wmjefferson/jeffersonwm#70": {"application":["Codex"],"model":["GPT-5.4","GPT-5.5","GPT-5.4 mini"],"thinking":["High"]},
  "wmjefferson/jeffersonwm#74": {"application":["Codex"],"model":["GPT-5.4 mini"],"thinking":["Medium"]},
  "wmjefferson/jeffersonwm#77": {"application":["Antigravity"],"model":["Claude Sonnet 4.6"]},
  "wmjefferson/jeffersonwm#78": {"application":["Codex"],"model":["GPT-5.5","GPT-5.4"],"thinking":["High"]},
  "wmjefferson/jeffersonwm#79": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "wmjefferson/jeffersonwm#80": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "wmjefferson/jeffersonwm#82": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "wmjefferson/jeffersonwm#84": {"application":["Antigravity"],"model":["Gemini 3.7 Flash"],"thinking":["Medium"]},
  "wmjefferson/jeffersonwm#86": {"application":["Antigravity"],"model":["Gemini 3.8 Flash","Gemini 3.7 Flash"]},
  "wmjefferson/jeffersonwm#87": {"application":["Antigravity"],"model":["Gemini 3.8 Flash"]},
  "wmjefferson/jeffersonwm#88": {"application":["Antigravity"],"model":["Gemini 3.8 Flash"]},
  "wmjefferson/jeffersonwm#90": {"application":["Codex"],"model":["GPT-5.6 Terra","GPT-5.5"],"thinking":["Medium"]},
  "wmjefferson/jeffersonwm#92": {"application":["Antigravity"],"model":["Gemini 3.8 Flash"]},
  "wmjefferson/jeffersonwm#93": {"application":["Antigravity"],"model":["Gemini 3.8 Flash"]},
  "wmjefferson/jeffersonwm#95": {"application":["Antigravity"],"model":["Gemini 3.8 Flash"]},
};

// Credits for writing or publishing an entry, matched by exact external ID.
const postNotes: Record<string, Credit> = {
  "2026-08-22-perihelion-local-folder-mode-checkpoint": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["High"]},
  "aphelion-auth-admin-export-checkpoint-2026-08-23": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["High"]},
  "aphelion-curation-reset-admin-pass-2026-08-11": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "aphelion-curation-workflow-filter-pass-2026-08-12": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "aphelion-final-curation-handoff-2026-08-13": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["High"]},
  "aphelion-image-library-intake-sequence-recovery-2026-11-08": {"application":["Codex"],"model":["GPT-5.6 Terra"],"thinking":["Medium"]},
  "aphelion-public-only-routing-2026-08-13": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["High"]},
  "aphelion-selected-download-auth-log-2026-08-25": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "auth-account-activity-layout-refinement-2026-10-30": {"application":["Codex"],"model":["GPT-5.6 Terra"],"thinking":["Medium"]},
  "battalion-v1.2.34-2026-06-10": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "clionidae-battalion-milestone-2026-06-05": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "clionidae-platform-refresh-shell-cleanup-2026-08-14": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["High"]},
  "clionidae-status-2026-06-02-working-shell": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "clionidae-v0.1.1-2026-06-06": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "clionidae-v0.1.5-visual-library-2026-06-27": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "cross-site-maintenance-auth-feed-2026-10-15": {"application":["Codex"],"model":["GPT-5.6 Terra"],"thinking":["Medium"]},
  "cross-site-maintenance-follow-up-2026-10-16": {"application":["Codex"],"model":["GPT-5.6 Terra"],"thinking":["Medium"]},
  "feed-v0.2.1-2026-06-08-repost": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "feed-v0.2.2-2026-06-27": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "feed-v0.2.3-2026-06-30": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["High"]},
  "identity-analytics-consent-trajectory-2026-10-17": {"application":["Codex"],"model":["GPT-5.6 Terra"],"thinking":["Medium"]},
  "jeffersonwm-publish-versioning-checkpoint-2026-08-06": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["High"]},
  "jeffersonwm-publishing-workflow-checkpoint-2026-08-05": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["High"]},
  "jeffersonwm-sitewide-auth-millionfold-checkpoint-2026-06-28": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["High"]},
  "manual-auth-dashboard-activity-checkpoint-2026-08-09": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "manual-jeffersonwm-2026-07-05-status-development-widget": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["High"]},
  "perihelion-auth-handoff-and-logout-gate-2026-08-23": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "perihelion-max-mode-prewarm-2026-08-06": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["High"]},
  "perihelion-server-library-auth-checkpoint-2026-08-27": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "perihelion-staging-video-readiness-2026-08-28": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "platform-identity-analytics-role-language-2026-10-02": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["Medium"]},
  "platform-safe-save-auth-env-guidance-2026-08-30": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "stallioneer-auth-inventory-options-checkpoint-2026-09-17": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["Medium"]},
  "stallioneer-background-inventory-layout-2026-09-05": {"application":["Codex"],"thinking":["High"]},
  "stallioneer-bulk-options-dns-checkpoint-2026-09-21": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["Medium"]},
  "stallioneer-first-checkpoint-2026-06-12": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "stallioneer-inventory-and-editing-polish-2026-09-06": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["High"]},
  "stallioneer-inventory-control-options-unification-2026-09-24": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["Medium"]},
  "stallioneer-scan-station-update-2026-06-14": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "stallioneer-stabilization-checkpoint-2026-10-12": {"application":["Codex"],"model":["GPT-5.5"],"thinking":["Medium"]},
  "stallioneer-v0.1.1-2026-06-13": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "stallioneer-v0.1.2-2026-06-18": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "stallioneer-v0.1.3-2026-06-20": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "stallioneer-v0.1.4-2026-06-25": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "tourbillion-v0.1.1-2026-06-09": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "trillions-integration-checkpoint-2026-06-04": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
  "vermilion-explainer-2026-06-11": {"application":["Codex"],"model":["GPT-5.4"],"thinking":["High"]},
};

// Some early release URLs referenced another project. Only verified links participate.
const reviewedLinks: Record<number, string> = {
  "32220": "wmjefferson/jeffersonwm#50",
  "32251": "wmjefferson/jeffersonwm#50",
  "32255": "wmjefferson/jeffersonwm#50",
  "33708": "wmjefferson/jeffersonwm#50",
  "40409": "wmjefferson/jeffersonwm#50",
  "53298": "wmjefferson/jeffersonwm#54",
  "63936": "wmjefferson/jeffersonwm#50",
  "9264": "wmjefferson/jeffersonwm#33",
  "9389": "wmjefferson/jeffersonwm#33",
};

type Row = { id: number; source: string; url: string | null; external_id?: string | null; github_credit?: string | null };

function ticketKey(row: Row) {
  const match = row.url?.match(/^https:\/\/github\.com\/([^/?#]+\/[^/?#]+)\/issues\/(\d+)\/?(?:[?#]|$)/i);
  if (!match) return '';
  const key = match[1].toLowerCase() + '#' + match[2];
  return row.source.toLowerCase() === 'github' || reviewedLinks[row.id] === key ? key : '';
}

function merge(target: Credit, credit?: Credit) {
  for (const field of fields) {
    const values = credit?.[field];
    if (!Array.isArray(values)) continue;
    const list = target[field] ??= [];
    for (const raw of values) {
      if (typeof raw !== 'string' || !raw.trim()) continue;
      const value = raw.trim();
      if (!list.some(existing => existing.toLowerCase() === value.toLowerCase())) list.push(value);
    }
  }
}

function flatten(credit: Credit): CreditBadge[] {
  const labels = new Set(credit.model);
  if (labels.has('Gemini 3.8 Flash')) labels.delete('Flash 3.8');
  // Display a known family name with the model, keeping every distinct version.
  if (labels.has('Claude') && labels.delete('Opus 4.6')) labels.add('Claude Opus 4.6');
  for (const family of ['Claude', 'Gemini']) {
    if ([...labels].some(name => name.startsWith(family + ' '))) labels.delete(family);
  }
  const versions = credit.version?.filter(v => !labels.has('GPT-' + v));
  const normalized = { ...credit, model: [...labels], version: versions };
  return fields.flatMap(field => (normalized[field] || []).map(value => ({ field, value })));
}

// Resolve the complete timeline before any week, site, or view filter is applied.
export function attachHistory<T extends Row>(rows: T[]): (T & { history?: History })[] {
  const tickets = new Map<string, Credit>();
  const entries = rows.map(row => {
    const key = ticketKey(row);
    const direct: Credit = {};
    if (row.github_credit) {
      try { merge(direct, JSON.parse(row.github_credit)); }
      catch { /* Keep the original entry visible even if the optional metadata is invalid. */ }
    }
    if (row.external_id) merge(direct, postNotes[row.external_id]);
    if (key) {
      const credit = tickets.get(key) ?? {};
      merge(credit, ticketNotes[key]);
      merge(credit, ticketLabels[key]);
      merge(credit, direct);
      tickets.set(key, credit);
    }
    return { row, key, direct };
  });
  return entries.map(({ row, key, direct }) => {
    const badges = flatten(tickets.get(key) ?? direct);
    return badges.length ? { ...row, history: { key, badges } } : row;
  });
}

