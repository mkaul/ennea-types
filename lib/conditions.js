// "It depends" (pure data and logic, no DOM): what decides between the two
// sides of a pair, and what somebody does then. Texts: CC0, LICENSE-CONTENT.
//
// Asked right after the answer "kommt darauf an", never repeated later.
// A statement answered with the middle ("teils, teils") offers the same
// follow-up, but only on request: it never opens by itself and never counts as
// open, so that nobody has a reason to avoid the middle. There `reason` is
// 'rolle' or 'anderes', and `then` 4 / 0 reads "rather true" / "rather not".
//
//   conditions:  { "<question id>": { reason, then?, text?, tone? } }
//                reason: id from CONDITIONS or 'rolle' | 'anderes' | 'keine'
//                then:   0 (left) or 4 (right) if the condition is met; if it
//                        is not met, the other side applies
//                text:   own words for 'anderes'
//                tone:   'good' | 'bad' | 'neutral', whether the own words
//                        name a favourable case (asked on the result page)
//   roles:       { "<role id>": "<name>" }
//   roleAnswers: { "<role id>:<question id>": 0..4 }, 2 = no difference
//
// All of this counts only while the question itself is answered with 2.
// It never changes the general score.
import { PAIRS, STATEMENTS } from './items.js';
import { t } from './i18n.js';
import { answerOf, cleanAnswers, cleanChoice, progress, score, certainty, UNDECIDED } from './scoring.js';

// One per type: what somebody checks before acting hints at the motive. That
// assignment is an assumption (docs/KONZEPT.md). Each pair offers four of them
// in words that fit its situation (`conditions` in lib/items.js). `question` is
// the common heading in the evaluation; `when` is used for conditions stored by
// earlier versions, which offered all nine everywhere.
export const CONDITIONS = [
  { type: 1, id: 'fair', get question() { return t('Ist es richtig und fair?', 'Is it right and fair?'); }, get when() { return t('Wenn es richtig und fair ist', 'If it is right and fair'); } },
  { type: 2, id: 'person', get question() { return t('Liegt mir die Person am Herzen?', 'Does the person mean a lot to me?'); }, get when() { return t('Wenn mir die Person am Herzen liegt', 'If the person means a lot to me'); } },
  { type: 3, id: 'erfolg', get question() { return t('Habe ich Aussicht auf Erfolg?', 'Do I have a chance of success?'); }, get when() { return t('Wenn ich Aussicht auf Erfolg habe', 'If I have a chance of success'); } },
  { type: 4, id: 'anliegen', get question() { return t('Bedeutet es mir wirklich etwas?', 'Does it really mean something to me?'); }, get when() { return t('Wenn es mir wirklich etwas bedeutet', 'If it really means something to me'); } },
  { type: 5, id: 'kraft', get question() { return t('Reichen Kraft und Zeit?', 'Are energy and time enough?'); }, get when() { return t('Wenn Kraft und Zeit reichen', 'If energy and time are enough'); } },
  { type: 6, id: 'verlass', get question() { return t('Ist auf die anderen Verlass?', 'Can the others be relied on?'); }, get when() { return t('Wenn auf die anderen Verlass ist', 'If the others can be relied on'); } },
  { type: 7, id: 'lust', get question() { return t('Habe ich Lust darauf?', 'Do I feel like it?'); }, get when() { return t('Wenn ich Lust darauf habe', 'If I feel like it'); } },
  { type: 8, id: 'selbst', get question() { return t('Habe ich es in der Hand?', 'Is it in my hands?'); }, get when() { return t('Wenn ich es in der Hand habe', 'If it is in my hands'); } },
  { type: 9, id: 'frieden', get question() { return t('Bleibt es friedlich?', 'Does it stay peaceful?'); }, get when() { return t('Wenn es friedlich bleibt', 'If it stays peaceful'); } },
];
export const OTHER_REASONS = [
  { id: 'rolle', get label() { return t('meine Rolle', 'my role'); } },
  { id: 'anderes', get label() { return t('etwas anderes', 'something else'); } },
  { id: 'keine', get label() { return t('keine Seite passt', 'neither side fits'); } },
];
export const TONES = ['good', 'neutral', 'bad'];
const BY_ID = new Map([...CONDITIONS, ...OTHER_REASONS].map(c => [c.id, c]));

/** Conditions offered for a pair: [{ id, type, text }] */
export const conditionsFor = q => q.conditions.map(({ type, text }) => ({ id: CONDITIONS[type - 1].id, type, text }));

// The radar shows six curves; more roles would not be readable.
export const MAX_ROLES = 5;
// [German, English]. A role keeps the name it was saved with.
export const ROLE_IDEAS = [
  ['Beruf', 'Work'], ['Partnerschaft', 'Partnership'], ['Elternrolle', 'Parenting'],
  ['Herkunftsfamilie', 'Family of origin'], ['Freundeskreis', 'Friends'], ['Ehrenamt', 'Volunteering'],
];

export const roleKey = (roleId, pairId) => `${roleId}:${pairId}`;

/** → [{ id, name }] in the order of creation. Tolerates broken imports. */
export function rolesOf(profile) {
  return Object.entries(profile?.roles ?? {})
    .filter(([, name]) => typeof name === 'string' && name.trim())
    .map(([id, name]) => ({ id, name: name.trim() }));
}

export const undecidedPairs = answers => PAIRS.filter(q => answerOf(answers, q.id) === UNDECIDED);

const STATEMENT_IDS = new Set(STATEMENTS.map(q => q.id));
const STATEMENT_REASONS = new Set(['rolle', 'anderes']);

/** Everything answered with 2 that may carry a condition. */
const conditional = answers => [...STATEMENTS, ...PAIRS].filter(q => answerOf(answers, q.id) === UNDECIDED);

// In the curves a statement counts only as a tendency (1 or 3 of 0..4): the
// follow-up asks no strength, and one statement weighs more than one pair.
const curveValue = (id, side) => (STATEMENT_IDS.has(id) ? (side + UNDECIDED) / 2 : side);

const isUndecided = (profile, pairId) => answerOf(profile?.answers, pairId) === UNDECIDED;

/** Stored role answer to a pair, or null. */
export const roleAnswer = (profile, roleId, pairId) => answerOf({ [pairId]: profile?.roleAnswers?.[roleKey(roleId, pairId)] }, pairId);

const hasRoleDifference = (profile, pairId) => rolesOf(profile).some(r => (roleAnswer(profile, r.id, pairId) ?? UNDECIDED) !== UNDECIDED);

/**
 * → { reason, then, text, tone } of a pair answered with "it depends", or null.
 * Profiles of version 1.0.2 have role answers without a reason.
 */
export function conditionOf(profile, pairId) {
  if (!isUndecided(profile, pairId)) return null;
  const c = profile.conditions?.[pairId];
  if (!BY_ID.has(c?.reason) || (STATEMENT_IDS.has(pairId) && !STATEMENT_REASONS.has(c.reason))) return hasRoleDifference(profile, pairId) ? { reason: 'rolle', then: null, text: '', tone: null } : null;
  const directed = c.reason !== 'rolle' && c.reason !== 'keine';
  return {
    reason: c.reason,
    then: directed && (c.then === 0 || c.then === 4) ? c.then : null,
    text: c.reason === 'anderes' && typeof c.text === 'string' ? c.text.trim() : '',
    tone: c.reason === 'anderes' && TONES.includes(c.tone) ? c.tone : null,
  };
}

export function isResolved(profile, pairId) {
  const c = conditionOf(profile, pairId);
  if (!c) return false;
  if (c.reason === 'keine') return true;
  return c.reason === 'rolle' ? hasRoleDifference(profile, pairId) : c.then !== null;
}

/** Pairs with "it depends" whose follow-up is still open. Always optional. */
export const openFollowUps = profile => undecidedPairs(profile?.answers).filter(q => !isResolved(profile, q.id));

/** Next pair with an open follow-up after `afterId` (wrapping), or null. */
export function nextFollowUp(profile, afterId = null) {
  const start = PAIRS.findIndex(q => q.id === afterId) + 1;
  const open = new Set(openFollowUps(profile));
  return [...PAIRS.slice(start), ...PAIRS.slice(0, start)].find(q => open.has(q)) ?? null;
}

/** What comes next: 'questions' | 'follow-ups' | 'self-check' | 'done' */
export function nextStep(profile) {
  if (progress(profile?.answers).open) return 'questions';
  if (cleanChoice(profile.choice) !== null) return 'done';
  return openFollowUps(profile).length ? 'follow-ups' : 'self-check';
}

// ── Rules in words ──────────────────────────────────────────────────────────

/** "Wenn …" for a condition of a pair; own words may start with "wenn" or "ob". */
export function whenText({ reason, text }, q) {
  if (reason !== 'anderes') {
    const offered = conditionsFor(q).find(c => c.id === reason);
    return offered ? t(`Wenn ${offered.text}`, `If ${offered.text}`) : BY_ID.get(reason).when;
  }
  const own = text.replace(/^(wenn|falls|ob|if|when|whether)\s+/i, '').replace(/[\s.,;:!?…]+$/, '');
  return own ? t(`Wenn ${own}`, `If ${own}`) : t('Wenn die Bedingung erfüllt ist', 'If the condition is met');
}

function sideText(q, value) {
  if (q.left) return value < UNDECIDED ? q.left.text : q.right.text;
  return value < UNDECIDED ? t('trifft eher nicht zu', 'rather not true') : t('trifft eher zu', 'rather true');
}

/** → [{ when, text }] for a resolved question; empty if no side fits. */
export function ruleOf(profile, q) {
  if (!isResolved(profile, q.id)) return [];
  const c = conditionOf(profile, q.id);
  if (c.reason === 'keine') return [];
  if (c.reason === 'rolle') {
    return rolesOf(profile)
      .map(r => ({ when: t(`Rolle ${r.name}`, `Role ${r.name}`), value: roleAnswer(profile, r.id, q.id) ?? UNDECIDED }))
      .filter(e => e.value !== UNDECIDED)
      .map(({ when, value }) => ({ when, text: sideText(q, value) }));
  }
  return [{ when: whenText(c, q), text: sideText(q, c.then) }, { when: t('Sonst', 'Otherwise'), text: sideText(q, 4 - c.then) }];
}

// ── Curves next to the general one ──────────────────────────────────────────

// Offered conditions are worded so that "met" is the favourable case. For own
// words the person says so (`tone`): an unfavourable one counts the other way
// round, one that is neither or not judged yet appears in the rules only.
// Three steps are enough, because the curve needs nothing but the direction.
const directedItems = profile => conditional(profile?.answers).flatMap(q => {
  const c = conditionOf(profile, q.id);
  if ((c?.then ?? null) === null) return [];
  if (c.reason !== 'anderes' || c.tone === 'good') return [{ id: q.id, then: c.then }];
  return c.tone === 'bad' ? [{ id: q.id, then: 4 - c.then }] : [];
});

/**
 * Own conditions with a finished follow-up: [{ when, pairIds, tone }]. The same
 * words used for several questions are one entry; `tone` is null while open.
 * `pairIds` holds the ids of pairs and statements alike.
 */
export function ownConditions(profile) {
  const byText = new Map();
  for (const q of conditional(profile?.answers)) {
    const c = conditionOf(profile, q.id);
    if (c?.reason !== 'anderes' || c.then === null || !c.text) continue;
    const when = whenText(c, q);
    const key = when.toLocaleLowerCase('de');
    const entry = byText.get(key);
    if (!entry) byText.set(key, { when, pairIds: [q.id], tone: c.tone });
    else {
      entry.pairIds.push(q.id);
      if (entry.tone !== c.tone) entry.tone = null;
    }
  }
  return [...byText.values()];
}

/**
 * → [{ key, kind: 'met' | 'unmet' | 'role', name, count, statements, answers }],
 * only those that differ from the general picture. `answers` can go into
 * score(); `count` is the number of answers that differ, `statements` how many
 * of them are statements.
 */
export function viewsOf(profile) {
  const general = cleanAnswers(profile?.answers);
  const view = (key, kind, name, changed) => ({
    key, kind, name,
    count: changed.length,
    statements: changed.filter(([id]) => STATEMENT_IDS.has(id)).length,
    answers: { ...general, ...Object.fromEntries(changed.map(([id, side]) => [id, curveValue(id, side)])) },
  });
  const directed = directedItems(profile);
  const byRole = conditional(profile?.answers).filter(q => conditionOf(profile, q.id)?.reason === 'rolle');
  return [
    view('met', 'met', t('Bedingung erfüllt', 'Condition met'), directed.map(e => [e.id, e.then])),
    view('unmet', 'unmet', t('Bedingung nicht erfüllt', 'Condition not met'), directed.map(e => [e.id, 4 - e.then])),
    ...rolesOf(profile).map(r => view(`role:${r.id}`, 'role', r.name, byRole
      .map(q => [q.id, roleAnswer(profile, r.id, q.id) ?? UNDECIDED]).filter(([, v]) => v !== UNDECIDED))),
  ].filter(v => v.count > 0);
}

/**
 * How `answers` differ from the general picture, in displayed (rounded)
 * points: [{ type, diff }] without zeros, largest difference first.
 */
export function shifts(profile, answers) {
  const general = score(profile?.answers);
  return score(answers)
    .map((e, i) => ({ type: e.type, diff: e.total === null ? 0 : Math.round(e.total) - Math.round(general[i].total) }))
    .filter(e => e.diff !== 0)
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff) || a.type - b.type);
}

// ── What tips the scales ────────────────────────────────────────────────────

const ENOUGH = 5;

/**
 * → { counts: [9 numbers], offered: [9 numbers], total, enough, top, agrees }
 * offered: how often each was on offer in the follow-ups answered so far.
 * top: type whose question is named most often; null if there are fewer than
 * five answers or none stands out (at least three times, 30 % of all, half of
 * the times it was on offer, no tie).
 * agrees: whether `top` is among the leading types of the general result.
 */
export function reasonPattern(profile) {
  const counts = CONDITIONS.map(() => 0);
  const offered = CONDITIONS.map(() => 0);
  for (const q of undecidedPairs(profile?.answers).filter(e => isResolved(profile, e.id))) {
    const named = CONDITIONS.find(c => c.id === conditionOf(profile, q.id).reason)?.type;
    if (named) counts[named - 1]++;
    for (const type of new Set([...q.conditions.map(c => c.type), ...(named ? [named] : [])])) offered[type - 1]++;
  }
  const total = counts.reduce((a, b) => a + b, 0);
  const best = Math.max(...counts);
  const first = counts.indexOf(best);
  const clear = total >= ENOUGH && best >= 3 && best / total >= 0.3 && best / offered[first] >= 0.5 && counts.lastIndexOf(best) === first;
  const top = clear ? CONDITIONS[first].type : null;
  const { level, leading } = top ? certainty(profile.answers) : {};
  return { counts, offered, total, enough: total >= ENOUGH, top, agrees: (level === 'clear' || level === 'close') && leading.includes(top) };
}
