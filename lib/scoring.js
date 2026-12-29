// Pure evaluation logic (no DOM) — tested in tests/suite.js.
//
// `answers` maps question ids to numbers: statements 0..4 (disagree … agree),
// pairs 0..4 (clearly the first … it depends … clearly the second). Anything else
// (imported files may contain whatever they like) counts as unanswered.
//
// There are no norms: values describe how somebody answered, not how they
// compare with other people.
import { STATEMENTS, PAIRS, QUESTIONS } from './items.js';

export const TYPE_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const NONE = 0; // self-check: "none of these fits"

const MAX = 4; // both parts have five answers
const IDS = new Set(QUESTIONS.map(q => q.id));
export const UNDECIDED = 2; // "it depends", the middle answer of a pair
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;

export function answerOf(answers, id) {
  const v = answers?.[id];
  return IDS.has(id) && Number.isInteger(v) && v >= 0 && v <= MAX ? v : null;
}

/** → { total, answered, open, percent } for all or the given questions. */
export function progress(answers, questions = QUESTIONS) {
  const total = questions.length;
  const answered = questions.filter(q => answerOf(answers, q.id) !== null).length;
  // floor: 100 % appears only when nothing is left open.
  return { total, answered, open: total - answered, percent: total ? Math.floor((answered / total) * 100) : 100 };
}

/** First unanswered question after `afterId` (wrapping), or null. */
export function nextOpen(answers, afterId = null) {
  const start = QUESTIONS.findIndex(q => q.id === afterId) + 1;
  return [...QUESTIONS.slice(start), ...QUESTIONS.slice(0, start)].find(q => answerOf(answers, q.id) === null) ?? null;
}

/** Copy of `answers` reduced to known ids and valid values. */
export function cleanAnswers(answers) {
  return Object.fromEntries(QUESTIONS.map(q => [q.id, answerOf(answers, q.id)]).filter(([, v]) => v !== null));
}

export function cleanChoice(choice) {
  return Number.isInteger(choice) && choice >= NONE && choice <= 9 ? choice : null;
}

// ── Scores ──────────────────────────────────────────────────────────────────

// Each answer turned into contributions { type, value 0..100 }.
const statementPoints = answers => STATEMENTS.flatMap(q => {
  const v = answerOf(answers, q.id);
  return v === null ? [] : [{ type: q.type, value: (q.reversed ? 4 - v : v) * 25 }];
});
const pairPoints = answers => PAIRS.flatMap(q => {
  const v = answerOf(answers, q.id);
  return v === null ? [] : [{ left: q.left.type, right: q.right.type, value: v * 25 }];
});

function statementMeans(points) {
  const byType = TYPE_NUMBERS.map(() => []);
  for (const p of points) byType[p.type - 1].push(p.value);
  return byType.map(list => (list.length ? mean(list) : null));
}

function pairMeans(points) {
  const byType = TYPE_NUMBERS.map(() => []);
  for (const p of points) {
    byType[p.right - 1].push(p.value);
    byType[p.left - 1].push(100 - p.value);
  }
  return byType.map(list => (list.length ? mean(list) : null));
}

const combine = (a, b) => (a === null ? b : b === null ? a : (a + b) / 2);

/**
 * → nine entries { type, statements, pairs, total }, 0..100 or null where
 * nothing was answered. Unanswered questions are left out of the mean, so an
 * incomplete test is less certain but not biased towards low values.
 */
export function score(answers) {
  const s = statementMeans(statementPoints(answers));
  const p = pairMeans(pairPoints(answers));
  return TYPE_NUMBERS.map((type, i) => ({ type, statements: s[i], pairs: p[i], total: combine(s[i], p[i]) }));
}

// ── How clear is the result? ────────────────────────────────────────────────

// Small seeded generator: the same answers must always give the same result.
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LEADING_SHARE = 0.8;
const EPS = 1e-9;

/**
 * Bootstrap: draws the given answers again and again (with replacement) and
 * counts which type comes out on top. `share` says how stable the lead is
 * under a slightly different selection of questions. It is NOT the
 * probability of "being" that type.
 *
 * → { shares: [9 numbers, sum 1], leading: [types, best first], level }
 * `leading` is the smallest group that together leads in 80 % of the draws.
 * level: 'clear' (one type) | 'close' (two or three) | 'open' | 'none' (no data)
 */
export function certainty(answers, { draws = 1000, seed = 9 } = {}) {
  const byType = TYPE_NUMBERS.map(() => []);
  for (const p of statementPoints(answers)) byType[p.type - 1].push(p.value);
  const pairs = pairPoints(answers);
  const actual = score(answers);
  // Without at least one answer per type there is nothing to compare.
  if (actual.some(e => e.total === null)) return { shares: TYPE_NUMBERS.map(() => 0), leading: [], level: 'none' };

  const rnd = random(seed);
  const pick = list => list[Math.floor(rnd() * list.length)];
  const wins = TYPE_NUMBERS.map(() => 0);
  for (let d = 0; d < draws; d++) {
    const s = byType.map(list => (list.length ? mean(list.map(() => pick(list))) : null));
    const p = pairs.length ? pairMeans(pairs.map(() => pick(pairs))) : TYPE_NUMBERS.map(() => null);
    // A type that no drawn pair contains keeps its actual value.
    const totals = s.map((v, i) => combine(v, pairs.length ? p[i] ?? actual[i].pairs : null));
    const best = Math.max(...totals);
    const top = totals.flatMap((v, i) => (v >= best - EPS ? [i] : []));
    for (const i of top) wins[i] += 1 / top.length;
  }

  const shares = wins.map(w => w / draws);
  const order = [...TYPE_NUMBERS].sort((a, b) => shares[b - 1] - shares[a - 1] || actual[b - 1].total - actual[a - 1].total || a - b);
  const leading = [];
  let sum = 0;
  for (const t of order) {
    leading.push(t);
    sum += shares[t - 1];
    if (sum >= LEADING_SHARE - EPS) break;
  }
  return { shares, leading, level: leading.length === 1 ? 'clear' : leading.length <= 3 ? 'close' : 'open' };
}

/**
 * Types to read in the self-check: everything that leads, at least three and
 * at most five, in an order that depends only on `key` and gives no hint.
 */
export function candidates(answers, key = '') {
  const { leading, shares, level } = certainty(answers);
  if (level === 'none') return [];
  const totals = score(answers).map(e => e.total);
  const order = [...TYPE_NUMBERS].sort((a, b) => shares[b - 1] - shares[a - 1] || totals[b - 1] - totals[a - 1] || a - b);
  return shuffled(order.slice(0, Math.min(5, Math.max(3, leading.length))), key);
}

/**
 * Whose fixation and blockage the result explains. The person's own choice comes
 * first, types that lead in the answers follow. Nothing without a choice when
 * no type stands out.
 * → { chosen: type | null, others: [types] }
 */
export function explainedTypes({ level, leading }, choice) {
  const chosen = cleanChoice(choice) || null; // NONE is no type either
  const front = level === 'clear' || level === 'close' ? leading : [];
  return { chosen, others: front.filter(type => type !== chosen) };
}

/** Copy in an order that looks random but depends only on `key`. */
export function shuffled(items, key) {
  const list = [...items];
  const rnd = random([...String(key)].reduce((n, c) => (Math.imul(n, 31) + c.codePointAt(0)) | 0, 7));
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// ── Answer quality ──────────────────────────────────────────────────────────

function correlation(a, b) {
  const ma = mean(a);
  const mb = mean(b);
  let ab = 0;
  let aa = 0;
  let bb = 0;
  a.forEach((x, i) => { ab += (x - ma) * (b[i] - mb); aa += (x - ma) ** 2; bb += (b[i] - mb) ** 2; });
  return aa < EPS || bb < EPS ? null : ab / Math.sqrt(aa * bb);
}

/**
 * Hints about the way of answering. Only for parts that are complete.
 * → array of 'uniform' | 'middle' | 'agreeing' | 'disagreeing' | 'undecided' | 'side' | 'parts'
 */
export function answerHints(answers) {
  const hints = [];
  const done1 = progress(answers, STATEMENTS).open === 0;
  const done2 = progress(answers, PAIRS).open === 0;

  if (done1) {
    const values = STATEMENTS.map(q => answerOf(answers, q.id));
    const share = v => values.filter(x => x === v).length / values.length;
    if (Math.max(...[0, 1, 2, 3, 4].map(share)) >= 0.8) hints.push('uniform');
    else {
      if (share(2) >= 0.5) hints.push('middle');
      // Agreeing to a statement AND to its opposite: compare both kinds.
      const avg = reversed => mean(STATEMENTS.filter(q => q.reversed === reversed).map(q => answerOf(answers, q.id)));
      const tendency = (avg(true) + avg(false)) / 2;
      if (tendency >= 2.8) hints.push('agreeing');
      if (tendency <= 1.2) hints.push('disagreeing');
    }
  }
  if (done2) {
    const decided = PAIRS.map(q => answerOf(answers, q.id)).filter(v => v !== UNDECIDED);
    if (decided.length <= PAIRS.length * (2 / 3)) hints.push('undecided');
    else {
      const second = decided.filter(v => v > UNDECIDED).length / decided.length;
      if (second >= 0.8 || second <= 0.2) hints.push('side');
    }
  }
  if (done1 && done2 && !hints.length) {
    const s = score(answers);
    const r = correlation(s.map(e => e.statements), s.map(e => e.pairs));
    if (r !== null && r < 0.1) hints.push('parts');
  }
  return hints;
}
