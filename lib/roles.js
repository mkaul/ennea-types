// Roles (pure logic, no DOM): how somebody answers "as a parent" or "at work"
// where the general answer was "undecided".
//
// Stored in the profile as two flat maps, so that the import rules in
// lib/merge.js work key by key and never drop an answer:
//   roles:       { "<role id>": "<name>" }
//   roleAnswers: { "<role id>:<question id>": 0..4 }
//
// Only pairs answered with "undecided" in general are asked again. If such an
// answer changes later, the role answers stay stored but no longer count.
import { PAIRS, SHEETS, chunk } from './items.js';
import { answerOf, cleanAnswers, cleanChoice, progress, score, UNDECIDED } from './scoring.js';

// The radar shows six curves: the general one and five roles.
export const MAX_ROLES = 5;
export const ROLE_IDEAS = ['Beruf', 'Partnerschaft', 'Elternrolle', 'Herkunftsfamilie', 'Freundeskreis', 'Ehrenamt'];

export const roleKey = (roleId, questionId) => `${roleId}:${questionId}`;

/** → [{ id, name }] in the order of creation. Tolerates broken imports. */
export function rolesOf(profile) {
  return Object.entries(profile?.roles ?? {})
    .filter(([, name]) => typeof name === 'string' && name.trim())
    .map(([id, name]) => ({ id, name: name.trim() }));
}

export const undecidedPairs = answers => PAIRS.filter(q => answerOf(answers, q.id) === UNDECIDED);

/** Valid answers of one role to the pairs that are undecided in general. */
export function roleAnswersOf(profile, roleId) {
  const own = Object.fromEntries(PAIRS.map(q => [q.id, profile?.roleAnswers?.[roleKey(roleId, q.id)]]));
  return Object.fromEntries(undecidedPairs(profile?.answers).map(q => [q.id, answerOf(own, q.id)]).filter(([, v]) => v !== null));
}

/** The general answers, with the undecided pairs replaced by the role's. */
export const answersInRole = (profile, roleId) => ({ ...cleanAnswers(profile?.answers), ...roleAnswersOf(profile, roleId) });

/** → { total, answered, open } for one role. */
export function roleProgress(profile, roleId) {
  const { total, answered, open } = progress(roleAnswersOf(profile, roleId), undecidedPairs(profile?.answers));
  return { total, answered, open };
}

export const openInRoles = profile => rolesOf(profile).reduce((n, r) => n + roleProgress(profile, r.id).open, 0);

/**
 * How a role differs from the general picture, in displayed (rounded) points:
 * [{ type, diff }] without zeros, largest difference first.
 */
export function roleShifts(profile, roleId) {
  const general = score(profile?.answers);
  return score(answersInRole(profile, roleId))
    .map((e, i) => ({ type: e.type, diff: e.total === null ? 0 : Math.round(e.total) - Math.round(general[i].total) }))
    .filter(e => e.diff !== 0)
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff) || a.type - b.type);
}

/**
 * Pages of the questionnaire for this profile: the fixed ones, plus the pages
 * of each role once all general questions are answered.
 */
export function sheetsFor(profile) {
  const pairs = progress(profile?.answers).open === 0 ? undecidedPairs(profile.answers) : [];
  const pages = chunk(pairs, 9);
  const roleSheets = rolesOf(profile).flatMap(role => pages.map((questions, i) => (
    { part: 3, key: `rolle-${role.id}-${i + 1}`, role, page: i + 1, pages: pages.length, questions })));
  return SHEETS.flatMap(s => (s.key === 'rollen' ? [s, ...roleSheets] : [s]));
}

/** First open question in the role pages after `after` (a roleKey), or null. */
export function nextOpenInRoles(profile, after = null) {
  const all = sheetsFor(profile).filter(s => s.role).flatMap(sheet => sheet.questions.map(q => ({ sheet, q, key: roleKey(sheet.role.id, q.id) })));
  const start = all.findIndex(e => e.key === after) + 1;
  return [...all.slice(start), ...all.slice(0, start)]
    .find(({ sheet, q }) => roleAnswersOf(profile, sheet.role.id)[q.id] === undefined) ?? null;
}

/**
 * What comes next: 'questions' | 'roles' (choose some, optional) |
 * 'role-questions' | 'self-check' | 'done'
 */
export function nextStep(profile) {
  if (progress(profile?.answers).open) return 'questions';
  if (openInRoles(profile)) return 'role-questions';
  if (cleanChoice(profile.choice) !== null) return 'done';
  return undecidedPairs(profile.answers).length && !rolesOf(profile).length ? 'roles' : 'self-check';
}
