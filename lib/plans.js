// Own plans and what became of them (pure logic, no DOM).
//
//   plans: { "<id>": { type, text, createdAt, tried?, note?, reviewedAt? } }
//          type:       the type whose experiment it started from
//          text:       own words, usually "Wenn …, dann …"
//          tried:      'yes' | 'partly' | 'no', missing until looked back on
//          note:       what happened, optional
//          reviewedAt: when `tried` was answered
//
// A plan stays open until it has been tried at least partly: planning alone
// changes little (docs/KONZEPT-ENTWICKLUNG.md). There are no reminders. The
// result page asks when it is opened anyway, from the next day on.
// Plans never change a score.
import { todayIso } from './ui.js';

export const TRIED = ['yes', 'partly', 'no'];
export const MAX_PLAN = 300;
export const MAX_NOTE = 1000;

const str = value => (typeof value === 'string' ? value.trim() : '');
const time = value => (Number.isNaN(Date.parse(value)) ? null : value);

/** → [{ id, type, text, createdAt, tried, note, reviewedAt }], newest first. Tolerates broken imports. */
export function plansOf(profile) {
  return Object.entries(profile?.plans ?? {})
    .filter(([, p]) => p && typeof p === 'object' && str(p.text))
    .map(([id, p]) => ({
      id,
      type: Number.isInteger(p.type) && p.type >= 1 && p.type <= 9 ? p.type : null,
      text: str(p.text),
      createdAt: time(p.createdAt),
      tried: TRIED.includes(p.tried) ? p.tried : null,
      note: str(p.note),
      reviewedAt: time(p.reviewedAt),
    }))
    .sort((a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')));
}

const isOpen = plan => plan.tried === null || plan.tried === 'no';
/** Usually one; two devices can each contribute their own. */
export const openPlans = profile => plansOf(profile).filter(isOpen);
export const donePlans = profile => plansOf(profile).filter(plan => !isOpen(plan));

/** Is it time to ask? From the calendar day after planning or after the last "not yet". */
export function reviewDue(plan, now = new Date()) {
  if (!isOpen(plan)) return false;
  const last = plan.reviewedAt ?? plan.createdAt;
  return !last || todayIso(new Date(last)) < todayIso(now);
}

/** Copy for a file that somebody else may read. */
export function withoutPlans({ plans, ...rest }) {
  return rest;
}
