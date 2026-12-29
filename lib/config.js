// Everything that identifies this app or describes its data lives here.
// `npm run check` verifies that APP_ID agrees with sw.js and manifest.json.

import { t } from './i18n.js';

export const APP_ID = 'ennea-typen';
export const APP_NAME = 'Ennea-Typen';

// Pages listed in the shared ☰ menu (lib/header-menu.js). A new page must
// also be added to PRECACHE_URLS in sw.js — `npm run check` catches it.
export const PAGES = [
  { key: 'start',    href: 'index.html',      get label() { return t('👤 Profile & Test', '👤 Profiles & test'); } },
  { key: 'result',   href: 'auswertung.html', get label() { return t('🕸️ Auswertung & Vergleich', '🕸️ Results & comparison'); } },
  { key: 'about',    href: 'info.html',       get label() { return t('ℹ️ Über den Test', 'ℹ️ About the test'); } },
  { key: 'settings', href: 'settings.html',   get label() { return t('⚙️ Einstellungen', '⚙️ Settings'); } },
];

// ── IndexedDB ───────────────────────────────────────────────────────────────
// Prefixed with APP_ID: several apps on one origin (e.g. GitHub Pages
// user.github.io/app-a, /app-b) share one IndexedDB namespace.
export const DB_NAME = APP_ID;

// Bump DB_VERSION whenever STORES changes. Missing stores/indexes are
// created automatically; anything else (renames, data rewrites) goes into
// upgradeDb() below.
export const DB_VERSION = 4; // 2: optional maps roles and roleAnswers in profiles, 3: conditions, 4: plans

// backup: true  → included in ZIP/JSON export and merged on import
// label(record) → how a record is named in the import preview
// mergeEntries  → maps whose entries are records themselves: the import merges
//                 them field by field instead of replacing an entry as a whole
// fields        → readable field names for the import preview
export const STORES = {
  // One record per run through the test, see lib/profiles.js.
  profiles: {
    keyPath: 'id',
    indexes: { updatedAt: 'updatedAt' },
    backup: true,
    mergeEntries: ['plans'],
    get title() { return t('Profile', 'Profiles'); },
    label: r => r.name || t('(ohne Namen)', '(unnamed)'),
    get fields() {
      return t(
        { name: 'Name', answers: 'Antworten', choice: 'Selbstabgleich', roles: 'Rollen', roleAnswers: 'Antworten in Rollen', conditions: 'Bedingungen', plans: 'Vorsätze', createdAt: 'angelegt' },
        { name: 'name', answers: 'answers', choice: 'self-check', roles: 'roles', roleAnswers: 'answers in roles', conditions: 'conditions', plans: 'plans', createdAt: 'created' },
      );
    },
  },
  // Device-local bookkeeping, never exported.
  meta: { keyPath: 'key', backup: false },
};

export function upgradeDb(db, oldVersion, tx) {
  // Example for a later schema change:
  // if (oldVersion < 2) { ...rewrite records via tx.objectStore('profiles')... }
}

// ── Backup format ───────────────────────────────────────────────────────────
// Bump SCHEMA_VERSION when the shape of exported records changes, and teach
// migrateBackup() to lift older exports to the current shape. Backups from
// a NEWER schema are rejected with a hint to update the app first.
export const SCHEMA_VERSION = 5;
export const BACKUP_FORMAT = `${APP_ID}-backup`;

export function migrateBackup(envelope) {
  // 1 → 2: profiles may carry roles and roleAnswers. 2 → 3: and conditions.
  // 3 → 4: a condition in own words may have a tone. 4 → 5: profiles may carry plans.
  // All are optional and role answers without a condition stay valid, so
  // older records are valid as they are.
  return { ...envelope, schemaVersion: SCHEMA_VERSION };
}

// ── Secrets (localStorage, never exported) ─────────────────────────────────
// This app needs no API keys.
export const SECRETS = [];
