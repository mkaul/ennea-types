// A profile is one run through the test:
//   { id, name, testVersion, answers: { "<question id>": number }, choice,
//     roles, roleAnswers, conditions, createdAt, updatedAt }
// roles, roleAnswers, conditions: see lib/conditions.js, missing in older records.
// choice: type picked in the self-check (0 = none fits), null while open.
// "Stand speichern" writes a single profile as a JSON file in the normal
// backup format, so ☰ → Importieren reads it like any other backup.
import { db, requestPersistence } from './db.js';
import { collectBackup, backupToJson, readBackupFile } from './backup.js';
import { saveFile } from './files.js';
import { toast, todayIso } from './ui.js';
import { getVersion } from './update.js';
import { cleanAnswers, cleanChoice } from './scoring.js';
import { TEST_VERSION } from './items.js';
import { roleKey } from './conditions.js';
import { t } from './i18n.js';

const STORE = 'profiles';

export function newProfile(name, { answers = {}, choice = null, roles = {}, roleAnswers = {}, conditions = {} } = {}) {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), name: name.trim() || t('Ohne Namen', 'Unnamed'), testVersion: TEST_VERSION, answers, choice, roles, roleAnswers, conditions, createdAt: now, updatedAt: now };
}

export async function createProfile(name, data) {
  const profile = newProfile(name, data);
  await db.put(STORE, profile);
  requestPersistence();
  return profile;
}

// Read-modify-write inside one transaction: a second tab or an import in the
// meantime can't be overwritten by a stale in-memory copy.
function change(id, mutate) {
  return db.update(STORE, id, current => current && { ...mutate(current), updatedAt: new Date().toISOString() });
}

export const setAnswer = (id, questionId, value) => change(id, p => ({ ...p, answers: { ...p.answers, [questionId]: value } }));
export const setChoice = (id, choice) => change(id, p => ({ ...p, choice }));
export const renameProfile = (id, name) => change(id, p => ({ ...p, name }));

export const setCondition = (id, pairId, condition) => change(id, p => ({ ...p, conditions: { ...p.conditions, [pairId]: condition } }));
/** Says whether own words name a favourable case, for all pairs that use them. */
export const setTone = (id, pairIds, tone) => change(id, p => ({
  ...p,
  conditions: { ...p.conditions, ...Object.fromEntries(pairIds.filter(q => p.conditions?.[q]).map(q => [q, { ...p.conditions[q], tone }])) },
}));
export const setRoleAnswer = (id, roleId, questionId, value) => change(id, p => ({ ...p, roleAnswers: { ...p.roleAnswers, [roleKey(roleId, questionId)]: value } }));
/** Adds a role or renames an existing one. */
export const setRole = (id, roleId, name) => change(id, p => ({ ...p, roles: { ...p.roles, [roleId]: name } }));
export const removeRole = (id, roleId) => change(id, p => ({
  ...p,
  roles: Object.fromEntries(Object.entries(p.roles ?? {}).filter(([key]) => key !== roleId)),
  roleAnswers: Object.fromEntries(Object.entries(p.roleAnswers ?? {}).filter(([key]) => !key.startsWith(roleKey(roleId, '')))),
}));

export function sortByUpdate(profiles) {
  return [...profiles].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

export function standFileName(name, now = new Date()) {
  const slug = String(name).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'profil';
  const time = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  return `ennea-typen-${slug}-${todayIso(now)}-${time}.json`;
}

export async function saveStand(id) {
  try {
    const profile = await db.get(STORE, id);
    if (!profile) return;
    const envelope = await collectBackup({ getAll: async () => [profile] }, { appVersion: await getVersion() });
    const result = await saveFile(await backupToJson(envelope), standFileName(profile.name));
    if (result !== 'cancelled') toast(t(`Stand von „${profile.name}“ gespeichert.`, `Snapshot of “${profile.name}” saved.`), { type: 'success' });
  } catch (err) {
    console.error(err);
    toast(`${t('Speichern fehlgeschlagen', 'Saving failed')}: ${err.message}`, { type: 'error', timeout: 6000 });
  }
}

/**
 * Profiles contained in a saved file (ZIP or JSON), for comparison only —
 * nothing is written to the database.
 */
export async function readProfiles(file) {
  const envelope = await readBackupFile(file);
  return (envelope.stores[STORE] || [])
    .filter(p => p && typeof p === 'object' && p.id)
    .map(p => ({
      id: String(p.id),
      name: String(p.name || t('Ohne Namen', 'Unnamed')),
      answers: cleanAnswers(p.answers),
      choice: cleanChoice(p.choice),
      roles: p.roles ?? {},
      roleAnswers: p.roleAnswers ?? {},
      conditions: p.conditions ?? {},
      updatedAt: p.updatedAt,
    }));
}
