// A profile is one run through the test:
//   { id, name, testVersion, answers: { "<question id>": number }, choice,
//     roles, roleAnswers, conditions, plans, createdAt, updatedAt }
// roles, roleAnswers, conditions: see lib/conditions.js, plans: see lib/plans.js,
// all missing in older records.
// choice: type picked in the self-check (0 = none fits), null while open.
// "Stand speichern" writes a single profile as a JSON file in the normal
// backup format, so ☰ → Importieren reads it like any other backup.
import { db, requestPersistence } from './db.js';
import { collectBackup, backupToJson, readBackupFile } from './backup.js';
import { saveFile } from './files.js';
import { h, toast, confirmDialog, todayIso } from './ui.js';
import { getVersion } from './update.js';
import { cleanAnswers, cleanChoice } from './scoring.js';
import { TEST_VERSION } from './items.js';
import { roleKey } from './conditions.js';
import { plansOf, withoutPlans, MAX_PLAN, MAX_NOTE } from './plans.js';
import { t } from './i18n.js';

const STORE = 'profiles';

export function newProfile(name, { answers = {}, choice = null, roles = {}, roleAnswers = {}, conditions = {}, plans = {} } = {}) {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), name: name.trim() || t('Ohne Namen', 'Unnamed'), testVersion: TEST_VERSION, answers, choice, roles, roleAnswers, conditions, plans, createdAt: now, updatedAt: now };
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

const changePlan = (id, planId, patch) => change(id, p => (p.plans?.[planId]
  ? { ...p, plans: { ...p.plans, [planId]: { ...p.plans[planId], ...patch } } } : p));
export const addPlan = (id, { type, text }) => change(id, p => ({
  ...p, plans: { ...p.plans, [crypto.randomUUID()]: { type, text: text.trim().slice(0, MAX_PLAN), createdAt: new Date().toISOString() } },
}));
export const setPlanText = (id, planId, text) => changePlan(id, planId, { text: text.trim().slice(0, MAX_PLAN) });
export const reviewPlan = (id, planId, { tried, note = '' }) => changePlan(id, planId, { tried, note: note.trim().slice(0, MAX_NOTE), reviewedAt: new Date().toISOString() });
export const removePlan = (id, planId) => change(id, p => ({ ...p, plans: Object.fromEntries(Object.entries(p.plans ?? {}).filter(([key]) => key !== planId)) }));

export function sortByUpdate(profiles) {
  return [...profiles].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

export function standFileName(name, now = new Date()) {
  const slug = String(name).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'profil';
  const time = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  return `ennea-typen-${slug}-${todayIso(now)}-${time}.json`;
}

// The same file serves as a backup and is handed on for comparison, so the
// person decides whether plans go into it. → true | false | null (cancelled)
async function includePlans() {
  const box = h('input', { type: 'checkbox', checked: true });
  const ok = await confirmDialog({
    title: t('Stand speichern', 'Save snapshot'),
    body: h('div', {},
      h('p', {}, t('Zu diesem Profil gehören Vorsätze und Rückblicke. Behalte sie in der Datei, wenn sie deine Sicherung ist. Lass sie weg, wenn du die Datei jemandem gibst.',
        'This profile contains plans and what became of them. Keep them in the file if it is your backup. Leave them out if you give the file to somebody.')),
      h('label', { class: 'check check-line' }, box, h('span', {}, t('Vorsätze und Rückblicke mitspeichern', 'Include plans and reviews')))),
    confirmLabel: t('Speichern', 'Save'),
  });
  return ok ? box.checked : null;
}

export async function saveStand(id) {
  try {
    let profile = await db.get(STORE, id);
    if (!profile) return;
    if (plansOf(profile).length) {
      const include = await includePlans();
      if (include === null) return;
      if (!include) profile = withoutPlans(profile);
    }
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
 * nothing is written to the database. Plans are left out: they are personal and
 * say nothing about the curves.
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
