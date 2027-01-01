// Result page: auswertung.html[?p=<profile id>]
// Overlays up to six curves and says for each how clear it is. A curve is a
// profile (stored or opened from a file) or one of its views: conditions met,
// not met, or one role (viewsOf() in lib/conditions.js).
import { db } from './lib/db.js';
import { h, toast, confirmDialog, formatDate, formatDateTime } from './lib/ui.js';
import { mountHeaderMenu } from './lib/header-menu.js';
import { registerServiceWorker } from './lib/update.js';
import { pickFiles } from './lib/files.js';
import { readProfiles, sortByUpdate, setTone, addPlan, setPlanText, reviewPlan, removePlan } from './lib/profiles.js';
import { openPlans, donePlans, reviewDue, MAX_PLAN, MAX_NOTE } from './lib/plans.js';
import { TYPES } from './lib/types.js';
import { nearMissesHome, nearMissesOf } from './lib/near-misses.js';
import { t, onLangChange } from './lib/i18n.js';
import { NONE, score, progress, certainty, answerHints, cleanChoice, explainedTypes } from './lib/scoring.js';
import { CONDITIONS, viewsOf, shifts, ruleOf, undecidedPairs, openFollowUps, nextFollowUp, reasonPattern, ownConditions } from './lib/conditions.js';
import { PAIRS, STATEMENTS, SHEETS } from './lib/items.js';
import { renderRadar, legendKey, signed, SERIES_STYLES } from './lib/radar.js';

registerServiceWorker();
mountHeaderMenu({ current: 'result' });

const $ = id => document.getElementById(id);
const MAX = SERIES_STYLES.length;

const hintText = key => ({
  uniform: t('Fast alle Aussagen haben dieselbe Antwort. Daraus lässt sich kein Muster ablesen.',
    'Almost all statements have the same answer. No pattern can be read from that.'),
  middle: t('Mindestens die Hälfte der Aussagen steht auf „teils, teils“. Das Profil fällt dadurch flach aus.',
    'At least half of the statements are set to “partly”. The profile therefore comes out flat.'),
  agreeing: t('Auch gegensätzlichen Aussagen wurde meist zugestimmt. Der Vergleich der Typen bleibt fair, das Ergebnis ist aber unschärfer.',
    'Even opposite statements were mostly agreed with. The comparison of types stays fair, but the result is less sharp.'),
  disagreeing: t('Auch gegensätzliche Aussagen wurden meist abgelehnt. Der Vergleich der Typen bleibt fair, das Ergebnis ist aber unschärfer.',
    'Even opposite statements were mostly rejected. The comparison of types stays fair, but the result is less sharp.'),
  undecided: t('Bei mindestens einem Drittel der Vergleiche kommt es darauf an. Das allgemeine Bild fällt dadurch flacher aus. Mehr sagen hier deine Bedingungen.',
    'For at least a third of the comparisons it depends. The general picture therefore comes out flatter. Your conditions tell more here.'),
  side: t('Bei den Vergleichen wurde fast immer dieselbe Seite gewählt. Der zweite Schritt sagt deshalb wenig aus.',
    'In the comparisons the same side was chosen almost every time. The second step therefore says little.'),
  parts: t('Aussagen und Vergleiche zeichnen verschiedene Bilder. Verlass dich hier eher auf die Beschreibungen als auf die Zahlen.',
    'Statements and comparisons paint different pictures. Rely on the descriptions rather than the numbers here.'),
})[key];

let stored = [];
const loaded = []; // opened from files, never written to the database
// key → colour slot. A profile keeps its colour while it stays selected.
const selected = new Map();

const typeName = n => `${n} · ${TYPES[n - 1].name}`;
const show = v => (v === null ? '–' : String(Math.round(v)));

// A profile is followed by its views: what changes with conditions and roles.
const entries = () => [
  ...stored.map(p => ({ key: `db:${p.id}`, profile: p, label: p.name, stored: true })),
  ...loaded,
].flatMap(e => [e, ...viewsOf(e.profile)
  .map(view => ({ ...e, key: `${e.key}#${view.key}`, view, parent: e.key, label: `${e.label} · ${view.name}` }))]);

const answersOf = e => (e.view ? e.view.answers : e.profile.answers);

function select(key) {
  const used = new Set(selected.values());
  const slot = [...Array(MAX).keys()].find(i => !used.has(i));
  if (slot === undefined) return false;
  selected.set(key, slot);
  return true;
}

// Built once per language, so that opened descriptions stay open when the
// selection changes.
const typeValues = TYPES.map(() => h('span', { class: 'type-values' }));

const signList = type => h('ul', { class: 'signs' },
  ...[t('Gedanke', 'Thought'), t('Verhalten', 'Behaviour'), t('Bei anderen', 'In others')]
    .map((label, i) => h('li', {}, h('strong', {}, `${label}: `), type.signs[i])));

function buildTypes() {
  const open = new Set([...$('types').querySelectorAll('details[open]')].map(e => e.id));
  const line = (label, text) => h('p', {}, h('strong', {}, label), text);
  $('types').replaceChildren(...TYPES.map((type, i) =>
    h('details', { class: 'type', id: `typ-${i + 1}`, open: open.has(`typ-${i + 1}`) },
      h('summary', {}, h('span', { class: 'type-title' }, typeName(i + 1)), typeValues[i]),
      line(t('Antrieb: ', 'Drive: '), `${type.motive}.`),
      ...type.portrait.map(p => h('p', {}, p)),
      line(t('Stärken: ', 'Strengths: '), type.strengths),
      line(t('Fixierung: ', 'Fixation: '), type.fixation),
      line(t('Blockade: ', 'Blockage: '), type.block),
      h('p', { class: 'signs-label' }, h('strong', {}, t('Woran du es merkst:', 'How you notice it:'))),
      signList(type),
      line(t('Unter Druck: ', 'Under pressure: '), type.pressure),
      line(t('Wohin es gehen kann: ', 'Where it can lead: '), type.direction),
      line(t('Ein kleiner Versuch: ', 'A small experiment: '), type.step),
      line(t('Leicht zu verwechseln: ', 'Easily confused: '), type.contrast),
      line(t('Frage zum Mitnehmen: ', 'A question to take with you: '), type.question),
      spiritualPath(type, i + 1, open))));
}

// Closed, and only in the descriptions, not with the result: which near miss
// fits is a guess from the motive and nothing the test has measured.
function spiritualPath(type, n, open) {
  const id = `weg-${n}`;
  return h('details', { class: 'path', id, open: open.has(id) },
    h('summary', {}, t('Falls du einen spirituellen Weg gehst', 'If you follow a spiritual path')),
    h('p', {}, type.path),
    h('p', {}, t('Sätze, die fast stimmen und hier leicht kippen:', 'Sentences that are almost true and easily tip over here:')),
    h('ul', {}, ...nearMissesOf(n).map(l => h('li', {}, h('a', { href: l.href }, l.title), ` (${l.map})`))),
    h('p', { class: 'muted small' },
      t('Das ist eine Vermutung aus dem Antrieb, kein Ergebnis des Tests. Andere können besser passen: ', 'This is a guess from the drive, not a result of the test. Others may fit better: '),
      h('a', { href: nearMissesHome() }, t('alle Near Misses', 'all near misses')), '.'));
}

function renderTypeValues(series) {
  typeValues.forEach((box, i) => box.replaceChildren(...series.map(s =>
    h('span', { class: 'type-value', title: s.label },
      legendKey(s.slot),
      h('span', { class: 'sr-only' }, `${s.label}: `),
      show(s.scores[i].total)))));
}

function pickRow({ key, profile, view, label }) {
  const p = progress(profile.answers);
  const slot = selected.get(key);
  const unit = !view?.statements ? [t('Vergleich', 'comparison'), t('Vergleiche', 'comparisons')] : [t('Antwort', 'answer'), t('Antworten', 'answers')];
  const state = view ? `${view.count} ${unit[view.count === 1 ? 0 : 1]}`
    : p.open ? t(`${p.percent} %`, `${p.percent}%`) : t('vollständig', 'complete');
  return h('label', { class: `pick${view ? ' pick-view' : ''}` },
    h('input', {
      type: 'checkbox', checked: slot !== undefined,
      onchange: e => {
        if (!e.target.checked) selected.delete(key);
        else if (!select(key)) toast(t(`Höchstens ${MAX} Kurven gleichzeitig.`, `No more than ${MAX} curves at a time.`));
        render();
      },
    }),
    slot === undefined ? h('span', { class: 'series-key', style: 'width:36px' }) : legendKey(slot),
    h('span', { class: 'pick-name' }, view ? h('span', { class: 'sr-only' }, label.slice(0, -view.name.length)) : null, view ? `${view.kind === 'role' ? t('Rolle: ', 'Role: ') : ''}${view.name}` : label),
    h('span', { class: 'muted small' }, state));
}

// Rebuilds the page from `stored`, `loaded` and `selected`; keyboard focus stays
// on the same control.
function render() {
  const focused = document.activeElement?.dataset?.key;
  const caret = document.activeElement?.selectionStart;
  const all = entries();
  for (const key of [...selected.keys()]) if (!all.some(e => e.key === key)) selected.delete(key);

  $('pick-list').replaceChildren(...all.map(pickRow));
  $('no-profiles').hidden = all.length > 0;

  const series = all
    .filter(e => selected.has(e.key))
    .map(e => ({
      ...e,
      slot: selected.get(e.key),
      scores: score(answersOf(e)),
      progress: progress(e.profile.answers),
    }));
  // Only curves of one person: the name would repeat itself in every label.
  if (series.some(s => s.view) && new Set(series.map(s => s.parent ?? s.key)).size === 1) {
    for (const s of series) s.label = s.view ? s.view.name : t('Allgemein', 'General');
  }

  $('chart').replaceChildren(renderRadar(series.filter(s => s.progress.answered)));
  $('legend').replaceChildren(...series.map(s =>
    h('li', {}, legendKey(s.slot), h('span', {}, s.label, s.progress.open ? t(' (vorläufig)', ' (preliminary)') : ''))));

  renderViewChart(series.filter(s => s.view));

  const open = series.filter(s => s.progress.open);
  $('incomplete').hidden = open.length === 0;
  $('incomplete').textContent = open.length
    ? `${t('Noch nicht vollständig', 'Not yet complete')}: ${open.map(s => `${s.label} (${s.progress.open} ${t('offen', 'open')})`).join(', ')}. ${t('Diese Werte sind vorläufig.', 'These values are preliminary.')}`
    : '';

  $('verdicts').replaceChildren(...series.flatMap(s => (s.view ? [viewCard(s)] : [verdictCard(s), conditionCard(s)])).filter(Boolean));
  renderValues(series);
  renderTypeValues(series);
  if (focused) {
    const el = document.querySelector(`[data-key="${CSS.escape(focused)}"]`);
    el?.focus({ preventScroll: true });
    if (el?.localName === 'textarea') el.setSelectionRange(caret, caret);
  }
}

// These curves often lie close to the general one. This chart enlarges the
// differences; each view is measured against its own profile.
function renderViewChart(series) {
  $('view-chart-card').hidden = series.length === 0;
  if (!series.length) return;
  const curves = series.map(s => {
    const diff = new Map(shifts(s.profile, s.view.answers).map(e => [e.type, e.diff]));
    return { ...s, scores: TYPES.map((_, i) => ({ type: i + 1, total: diff.get(i + 1) ?? 0 })) };
  });
  const largest = Math.max(...curves.flatMap(s => s.scores.map(e => Math.abs(e.total))));
  const range = Math.max(5, Math.ceil(largest / 5) * 5);
  $('view-chart').replaceChildren(renderRadar(curves, { range }));
  $('view-legend').replaceChildren(...curves.map(s => h('li', {}, legendKey(s.slot), h('span', {}, s.label))));
  $('view-chart-help').textContent = t(`Vergrößert dargestellt: Die mittlere Linie (0) ist das allgemeine Bild. Weiter außen ist ein Typ dann stärker, weiter innen schwächer. Der Rand steht für ${range} Punkte Unterschied.`,
    `Shown enlarged: the middle line (0) is the general picture. Further out a type is stronger, further in weaker. The rim stands for a difference of ${range} points.`);
}

const listTypes = types => types.map(typeName).join(types.length === 2 ? t(' und ', ' and ') : ', ').replace(/, ([^,]*)$/, t(' und $1', ' and $1'));

const WHERE = {
  met: () => [t('Sind deine Bedingungen erfüllt, weisen die Antworten', 'When your conditions are met, the answers point')],
  unmet: () => [t('Sind sie nicht erfüllt, weisen die Antworten', 'When they are not met, the answers point')],
  role: view => [t('In der Rolle ', 'In the role '), h('strong', {}, view.name), t(' weisen deine Antworten', ' your answers point')],
};

function verdictText({ level, leading }, view) {
  const where = view ? WHERE[view.kind](view) : [t('Deine Antworten weisen', 'Your answers point')];
  if (level === 'none') return t('Für eine Aussage fehlen noch Antworten zu einigen Typen.', 'Answers on some types are still missing before anything can be said.');
  if (level === 'clear') return [...where, t(' klar auf ', ' clearly to '), h('strong', {}, `${t('Typ', 'Type')} ${typeName(leading[0])}`), '.'];
  if (level === 'close') return [t('Nah beieinander liegen ', 'Close together are '), h('strong', {}, `${t('Typ', 'types')} ${listTypes(leading)}`), t('. Die Antworten entscheiden nicht zwischen ihnen.', '. The answers do not decide between them.')];
  return t('Kein Typ tritt deutlich hervor. Lies die Beschreibungen und geh nach deinem eigenen Eindruck.', 'No type stands out clearly. Read the descriptions and go by your own impression.');
}

function choiceText(profile, { leading }) {
  const choice = cleanChoice(profile.choice);
  if (choice === null) return null;
  if (choice === NONE) return t('Im Selbstabgleich hat keine der gezeigten Beschreibungen gepasst.', 'In the self-check none of the descriptions shown fitted.');
  const agrees = leading.includes(choice);
  return [t('Im Selbstabgleich gewählt: ', 'Chosen in the self-check: '), h('strong', {}, `${t('Typ', 'Type')} ${typeName(choice)}`),
    agrees ? t('. Das passt zu den Antworten.', '. That matches the answers.')
      : t('. Die Antworten legen etwas anderes nahe; lies am besten beide Beschreibungen.', '. The answers suggest something else; best read both descriptions.')];
}

// ── Own plans (lib/plans.js) ────────────────────────────────────────────────

// Unsaved input, so that a rebuild of the page does not lose it.
// '<profile id>' → { text } for a new plan
// '<plan id>'    → { mode: 'edit', text } | { mode: 'review', tried, note } | { mode: 'later' }
const drafts = new Map();

function setDraft(key, draft, focusKey) {
  if (draft) drafts.set(key, draft);
  else drafts.delete(key);
  render();
  if (focusKey) document.querySelector(`[data-key="${CSS.escape(focusKey)}"]`)?.focus();
}

// Keeps the input if saving fails.
async function savePlan(draftKey, write, message) {
  try {
    await write();
    drafts.delete(draftKey);
    stored = sortByUpdate(await db.getAll('profiles'));
    render();
    toast(message, { type: 'success' });
  } catch (err) {
    console.error(err);
    toast(`${t('Der Vorsatz wurde NICHT gespeichert', 'The plan was NOT saved')}: ${err.message}`, { type: 'error', timeout: 8000 });
  }
}

const button = (label, onclick, props = {}) => h('button', { type: 'button', class: 'btn', onclick, ...props }, label);

function planEditor(draftKey, save) {
  const draft = drafts.get(draftKey);
  const saveButton = button(t('Speichern', 'Save'), () => save(draft.text), { class: 'btn btn-primary', disabled: !draft.text.trim() });
  return h('div', { class: 'plan-form' },
    h('label', { class: 'field' }, h('span', {}, t('In deinen Worten: Wenn …, dann …', 'In your own words: If …, then …')),
      h('textarea', { 'data-key': `plan-text-${draftKey}`, maxlength: String(MAX_PLAN), rows: '3',
        oninput: e => { draft.text = e.target.value; saveButton.disabled = !draft.text.trim(); } }, draft.text)),
    h('p', { class: 'muted small' }, t('Pass ihn an deinen Alltag an: eine Lage, die du bemerkst, und etwas Kleines, das du selbst tun kannst.',
      'Adapt it to your everyday life: a situation you will notice and something small that you can do yourself.')),
    h('div', { class: 'row' }, saveButton, button(t('Abbrechen', 'Cancel'), () => setDraft(draftKey, null))));
}

// The app's experiment, until somebody makes it a plan of their own. While one
// is open there is no second suggestion.
function suggestion(s, type) {
  const { id } = s.profile;
  if (s.stored && openPlans(s.profile).length) return null;
  return h('div', { class: 'step' },
    h('h4', {}, t('Ein kleiner Versuch', 'A small experiment')),
    h('p', {}, TYPES[type - 1].step),
    s.stored && (drafts.has(id)
      ? planEditor(id, text => savePlan(id, () => addPlan(id, { type, text }), t('Vorsatz gespeichert. Ab morgen fragt dich diese Seite, was daraus geworden ist.', 'Plan saved. From tomorrow this page will ask what became of it.')))
      : h('div', { class: 'row' }, button(t('Als Vorsatz übernehmen', 'Make it my plan'), () => setDraft(id, { text: TYPES[type - 1].step }, `plan-text-${id}`), { 'data-key': `plan-new-${id}` }))));
}

const triedLabels = () => ({ yes: t('ja', 'yes'), partly: t('teilweise', 'partly'), no: t('noch nicht', 'not yet') });

function reviewForm(s, plan) {
  const draft = drafts.get(plan.id) ?? { mode: 'review', tried: null, note: plan.note };
  const saved = () => (draft.tried === 'no'
    ? t('Gespeichert. Der Vorsatz bleibt offen.', 'Saved. The plan stays open.')
    : t('Rückblick gespeichert.', 'Review saved.'));
  return h('div', { class: 'plan-form' },
    h('h4', {}, t('Hast du es ausprobiert?', 'Have you tried it?')),
    h('div', { class: 'tone-options', role: 'group', 'aria-label': t('Hast du es ausprobiert?', 'Have you tried it?') },
      ...Object.entries(triedLabels()).map(([tried, label]) => button(label, () => setDraft(plan.id, { ...draft, tried }),
        { class: 'btn btn-option', 'data-key': `plan-${plan.id}-${tried}`, 'aria-pressed': String(draft.tried === tried) }))),
    h('label', { class: 'field' }, h('span', {}, t('Was ist passiert? (freiwillig)', 'What happened? (optional)')),
      h('textarea', { 'data-key': `plan-note-${plan.id}`, maxlength: String(MAX_NOTE), rows: '3',
        oninput: e => { draft.note = e.target.value; drafts.set(plan.id, draft); } }, draft.note)),
    h('div', { class: 'row' },
      button(t('Rückblick speichern', 'Save review'), () => savePlan(plan.id, () => reviewPlan(s.profile.id, plan.id, draft), saved()), { class: 'btn btn-primary', disabled: !draft.tried }),
      button(t('Später', 'Later'), () => setDraft(plan.id, { mode: 'later' }))));
}

async function askRemovePlan(s, plan) {
  const ok = await confirmDialog({
    title: t('Vorsatz löschen?', 'Delete plan?'),
    body: h('div', {}, h('p', {}, plan.text), plan.note && h('p', { class: 'muted small' }, t('Der Rückblick dazu wird mitgelöscht.', 'The review of it will be deleted too.'))),
    confirmLabel: t('Löschen', 'Delete'),
    danger: true,
  });
  if (ok) await savePlan(plan.id, () => removePlan(s.profile.id, plan.id), t('Vorsatz gelöscht.', 'Plan deleted.'));
}

// Open plans stand above everything else in the card: that is why somebody
// comes back to this page.
function openPlanBoxes(s) {
  if (!s.stored) return [];
  return openPlans(s.profile).map(plan => {
    const mode = drafts.get(plan.id)?.mode ?? (reviewDue(plan) ? 'review' : null);
    const heading = h('h3', {}, t('Dein Vorsatz', 'Your plan'));
    if (mode === 'edit') {
      return h('div', { class: 'step plan' }, heading,
        planEditor(plan.id, text => savePlan(plan.id, () => setPlanText(s.profile.id, plan.id, text), t('Vorsatz geändert.', 'Plan changed.'))));
    }
    return h('div', { class: 'step plan' }, heading,
      h('p', { class: 'plan-text' }, plan.text),
      h('p', { class: 'muted small' }, [
        plan.createdAt && t(`vom ${formatDate(plan.createdAt)}`, `from ${formatDate(plan.createdAt)}`),
        plan.tried === 'no' && t(`zuletzt am ${formatDate(plan.reviewedAt)}: noch nicht ausprobiert`, `last on ${formatDate(plan.reviewedAt)}: not tried yet`),
      ].filter(Boolean).join(' · ')),
      plan.tried === 'no' && plan.note && mode !== 'review' && h('p', { class: 'plan-text' }, plan.note),
      plan.tried === 'no' && h('p', { class: 'muted small' }, t('Vielleicht ist er noch zu groß. Du kannst ihn ändern und kleiner machen.', 'Perhaps it is still too big. You can change it and make it smaller.')),
      mode === 'review' && reviewForm(s, plan),
      h('div', { class: 'row' },
        mode !== 'review' && button(t('Rückblick eintragen', 'Add a review'), () => setDraft(plan.id, { mode: 'review', tried: null, note: plan.note }, `plan-${plan.id}-yes`), { 'data-key': `plan-review-${plan.id}` }),
        button(t('Ändern', 'Change'), () => setDraft(plan.id, { mode: 'edit', text: plan.text }, `plan-text-${plan.id}`), { 'data-key': `plan-edit-${plan.id}` }),
        button(t('Löschen', 'Delete'), () => askRemovePlan(s, plan), { 'data-key': `plan-remove-${plan.id}` })));
  });
}

const historyOpen = new Set();

function planHistory(s) {
  const done = s.stored ? donePlans(s.profile) : [];
  if (!done.length) return null;
  return h('details', { class: 'plan-history', open: historyOpen.has(s.key), ontoggle: e => (e.target.open ? historyOpen.add(s.key) : historyOpen.delete(s.key)) },
    h('summary', {}, `${t('Deine bisherigen Vorsätze', 'Your earlier plans')} (${done.length})`),
    h('ul', { class: 'plan-list' }, ...done.map(plan => h('li', {},
      h('strong', { class: 'plan-text' }, plan.text),
      h('p', { class: 'muted small' }, [formatDate(plan.reviewedAt ?? plan.createdAt), `${t('ausprobiert', 'tried')}: ${triedLabels()[plan.tried]}`].filter(Boolean).join(' · ')),
      plan.note && h('p', { class: 'plan-text' }, plan.note),
      h('div', { class: 'row' }, button(t('Löschen', 'Delete'), () => askRemovePlan(s, plan), { 'data-key': `plan-remove-${plan.id}`, 'aria-label': `${t('Löschen', 'Delete')}: ${plan.text}` }))))));
}

// Opened or closed patterns stay that way when the page is rebuilt.
const patternsOpen = new Map();

// From noticing a pattern to trying something else. The experiment is only
// offered for the type somebody chose: three at once would be a list, not a try.
function patterns(s, result) {
  const { key, stored: isStored, profile, progress: { open } } = s;
  const { chosen, others } = explainedTypes(result, profile.choice);
  const selfCheck = isStored && !open && cleanChoice(profile.choice) === null
    && h('p', { class: 'self-check-link', style: 'margin:0' }, t('Welche Beschreibung passt am besten? Wähle im ', 'Which description fits best? Choose in the '),
      h('a', { href: `test.html?p=${encodeURIComponent(profile.id)}&b=selbst` }, t('Selbstabgleich', 'self-check')),
      t(', dann steht hier auch ein kleiner Versuch.', ', then a small experiment will appear here too.'));
  if (!chosen && !others.length) return selfCheck || null;

  const content = n => {
    const type = TYPES[n - 1];
    return [
      h('h4', {}, t('Woran du es merkst', 'How you notice it')),
      signList(type),
      h('h4', {}, t('Was dahintersteckt', 'What is behind it')),
      h('p', {}, h('strong', {}, t('Fixierung: ', 'Fixation: ')), type.fixation),
      h('p', {}, h('strong', {}, t('Blockade: ', 'Blockage: ')), type.block),
      h('h4', {}, t('Was du daran hast', 'What it gives you')),
      h('p', {}, type.strengths),
      h('h4', {}, t('Wohin es gehen kann', 'Where it can lead')),
      h('p', {}, type.direction),
      n === chosen && suggestion(s, n),
    ];
  };
  const folded = n => {
    const id = `${key}|${chosen}|${n}`;
    return h('details', { class: 'pattern', 'data-type': String(n), open: patternsOpen.get(id) ?? !chosen, ontoggle: e => patternsOpen.set(id, e.target.open) },
      h('summary', {}, chosen ? `${t('Nach den Antworten vorn', 'Ahead by the answers')}: ${typeName(n)}` : typeName(n)), ...content(n));
  };
  const single = chosen ?? (others.length === 1 ? others[0] : null);
  return h('div', { class: 'patterns' },
    h('h3', {}, t('Erkennen und ausprobieren', 'Notice and try out'), single ? `: ${typeName(single)}` : ''),
    single && h('div', { class: 'pattern', 'data-type': String(single) }, ...content(single)),
    ...others.filter(n => n !== single).map(folded),
    h('p', { class: 'pause' }, h('strong', {}, t('Bevor du handelst: ', 'Before you act: ')),
      t('Was spüre ich im Körper? Was fühle ich? Was will ich jetzt sofort tun? Das Gefühl darf da sein, auch wenn du dem Drang nicht folgst.',
        'What do I sense in my body? What do I feel? What do I want to do right now? The feeling may be there, even if you do not follow the urge.')),
    h('p', { class: 'ask' }, h('strong', {}, t('Frag jemanden, der dich gut kennt: ', 'Ask somebody who knows you well: ')), t('„Woran merkst du, dass ich gerade in diesem Muster bin?“', '“How can you tell that I am in this pattern right now?”')),
    selfCheck,
    h('p', { class: 'muted small', style: 'margin:0' }, t('Das ist eine Deutung, kein Befund. Prüf selbst, was davon du an dir kennst.', 'This is an interpretation, not a finding. Check for yourself which of it you recognise.')));
}

// Short form for conditions and roles; nothing where no type stands out.
function fixations({ level, leading }) {
  if (level !== 'clear' && level !== 'close') return null;
  return h('div', {},
    h('h3', {}, leading.length > 1 ? t('Fixierungen und Blockaden dahinter', 'The fixations and blockages behind them') : t('Fixierung und Blockade dahinter', 'The fixation and blockage behind it')),
    h('div', { class: 'fixations' }, ...leading.map(n => h('div', {},
      h('p', {}, h('strong', {}, `${typeName(n)}. ${t('Fixierung', 'Fixation')}: `), TYPES[n - 1].fixation),
      h('p', {}, h('strong', {}, t('Blockade: ', 'Blockage: ')), TYPES[n - 1].block)))),
    h('p', { class: 'muted small', style: 'margin:0.6rem 0 0' }, t('Das ist eine Deutung, kein Befund. Prüf selbst, was davon du an dir kennst.', 'This is an interpretation, not a finding. Check for yourself which of it you recognise.')));
}

function shiftText(profile, view) {
  const list = shifts(profile, view.answers);
  if (!list.length) return t('Kein Unterschied zu deinem allgemeinen Bild.', 'No difference from your general picture.');
  const part = (label, items) => items.length > 0 && `${label}: ${items.slice(0, 3).map(e => `${typeName(e.type)} (${signed(e.diff)})`).join(', ')}`;
  return `${t('Gegenüber deinem allgemeinen Bild', 'Compared with your general picture')} ${[part(t('stärker', 'stronger'), list.filter(e => e.diff > 0)), part(t('schwächer', 'weaker'), list.filter(e => e.diff < 0))].filter(Boolean).join('; ')}.`;
}

const cardTitle = (s, text = s.label) => h('h2', { style: 'margin:0;display:flex;align-items:center;gap:0.5rem' }, legendKey(s.slot), h('span', {}, text));

// Fewer pairs say nothing about a role or condition as a whole.
const MIN_PAIRS = 3;

function viewCard(s) {
  const { view, profile } = s;
  const result = certainty(view.answers);
  const general = certainty(profile.answers);
  const same = result.level === general.level && result.leading.join() === general.leading.join();
  const pairs = view.count - view.statements;
  const from = view.statements
    ? t(`${pairs} von ${PAIRS.length} Vergleichen und ${view.statements} von ${STATEMENTS.length} Aussagen`, `${pairs} of ${PAIRS.length} comparisons and ${view.statements} of ${STATEMENTS.length} statements`)
    : t(`${pairs} von ${PAIRS.length} Vergleichen`, `${pairs} of ${PAIRS.length} comparisons`);
  const basis = t(`Beruht auf ${from}. Alles Übrige stammt aus den allgemeinen Antworten, deshalb fallen die Unterschiede eher klein aus.`,
    `Based on ${from}. Everything else comes from the general answers, so the differences tend to be small.`);
  return h('article', { class: `card stack verdict-card view-card series-${s.slot + 1}`, 'data-level': result.level, 'data-kind': view.kind },
    cardTitle(s),
    h('p', { class: 'verdict' }, ...(view.count < MIN_PAIRS ? [t('Noch zu wenige Antworten für eine Aussage.', 'Still too few answers to say anything.')] : [verdictText(result, view)].flat())),
    h('p', { class: 'view-shifts', style: 'margin:0' }, shiftText(profile, view)),
    same || view.count < MIN_PAIRS ? null : fixations(result),
    h('p', { class: 'muted small', style: 'margin:0' }, view.kind === 'unmet' ? `${basis} ${t('Diese Kurve ist das Gegenstück zu „Bedingung erfüllt“.', 'This curve is the counterpart of “condition met”.')}` : basis));
}

function patternText(profile) {
  const { total, enough, top, agrees } = reasonPattern(profile);
  if (!enough) return t(`Bisher ${total === 1 ? 'ist eine dieser Fragen' : `sind ${total} dieser Fragen`} genannt. Für ein Muster ist das zu wenig.`,
    `So far ${total === 1 ? 'one of these questions has' : `${total} of these questions have`} been named. That is too few for a pattern.`);
  if (!top) return t('Keine dieser Fragen sticht deutlich hervor.', 'None of these questions clearly stands out.');
  return [t(`Am häufigsten entscheidet: „${CONDITIONS[top - 1].question}“ Das ist das Anliegen von `, `What decides most often: “${CONDITIONS[top - 1].question}” That is the concern of `),
    h('strong', {}, `${t('Typ', 'type')} ${typeName(top)}`),
    agrees ? t('. Es passt zu deinen übrigen Antworten.', '. It matches your other answers.')
      : t(`. Deine übrigen Antworten legen das nicht nahe. Lies die Beschreibung von Typ ${top} trotzdem: Vielleicht ist es ein Motiv, das man deinem Verhalten nicht ansieht.`,
        `. Your other answers do not suggest it. Read the description of type ${top} all the same: it may be a motive that does not show in your behaviour.`)];
}

const toneLabels = () => ({ good: t('günstig', 'favourable'), neutral: t('weder noch', 'neither'), bad: t('ungünstig', 'unfavourable') });

// Own words: only the person knows whether they name a favourable case.
function toneQuestions(s) {
  const own = s.stored ? ownConditions(s.profile) : [];
  if (!own.length) return null;
  const judge = async (entry, tone) => {
    try {
      await setTone(s.profile.id, entry.pairIds, tone);
      stored = sortByUpdate(await db.getAll('profiles'));
      // The first judgement may create these curves: show them at once.
      const views = entries().filter(e => e.parent === s.key && (e.view.kind === 'met' || e.view.kind === 'unmet'));
      if (tone !== 'neutral') for (const e of views) if (!selected.has(e.key)) select(e.key);
      render();
    } catch (err) {
      console.error(err);
      toast(`${t('Die Einordnung wurde NICHT gespeichert', 'The rating was NOT saved')}: ${err.message}`, { type: 'error', timeout: 8000 });
    }
  };
  return h('div', { class: 'tones' },
    h('h3', {}, t('Deine eigenen Bedingungen', 'Your own conditions')),
    h('p', { class: 'muted small', style: 'margin:0' }, t('Ist das für dich eher ein günstiger oder ein ungünstiger Umstand? Danach zählt die Bedingung auch für die Kurven „erfüllt“ (günstig) und „nicht erfüllt“ (ungünstig). „Weder noch“ bleibt außen vor.',
      'Is this rather a favourable or an unfavourable circumstance for you? Accordingly the condition also counts for the curves “met” (favourable) and “not met” (unfavourable). “Neither” is left out.')),
    ...own.map(entry => h('div', { class: 'tone-row' },
      h('span', {}, `${entry.when} …`),
      h('div', { class: 'tone-options', role: 'group', 'aria-label': `${entry.when}: ${t('günstig oder ungünstig?', 'favourable or unfavourable?')}` },
        ...Object.entries(toneLabels()).map(([tone, label]) => h('button', {
          type: 'button', class: 'btn btn-option', 'data-key': `tone-${s.profile.id}-${entry.pairIds[0]}-${tone}`,
          'aria-pressed': String(entry.tone === tone), onclick: () => judge(entry, tone),
        }, label))))));
}

// Lists of rules stay as they were opened or closed when the page is rebuilt.
const rulesOpen = new Map();

// What tips the scales, and the rules in the person's own situations.
function conditionCard(s) {
  const undecided = undecidedPairs(s.profile.answers);
  const statements = STATEMENTS.filter(q => ruleOf(s.profile, q).length);
  if (!undecided.length && !statements.length) return null;
  const rules = [...undecided, ...statements].map(q => ({ q, rule: ruleOf(s.profile, q) })).filter(e => e.rule.length);
  const { counts, offered, total } = reasonPattern(s.profile);
  const named = CONDITIONS.map((c, i) => ({ ...c, count: counts[i], offered: offered[i] })).filter(c => c.count).sort((a, b) => b.count - a.count || a.type - b.type);
  const open = openFollowUps(s.profile).length;
  const next = nextFollowUp(s.profile);
  return h('article', { class: `card stack condition-card series-${s.slot + 1}` },
    cardTitle(s, t('Worauf es bei dir ankommt', 'What it depends on for you')),
    undecided.length > 0 && h('p', { style: 'margin:0' }, t(`Bei ${undecided.length} von ${PAIRS.length} Vergleichen hast du „kommt darauf an“ gewählt.`, `You chose “it depends” in ${undecided.length} of ${PAIRS.length} comparisons.`)),
    statements.length > 0 && h('p', { class: 'statement-count', style: 'margin:0' }, statements.length === 1
      ? t('Bei einer Aussage hast du angegeben, wovon es abhängt.', 'For one statement you said what it depends on.')
      : t(`Bei ${statements.length} Aussagen hast du angegeben, wovon es abhängt.`, `For ${statements.length} statements you said what it depends on.`)),
    total > 0 && h('div', {},
      h('h3', {}, t('Was den Ausschlag gibt', 'What tips the scales')),
      h('ul', { class: 'shares' }, ...named.map(c => h('li', {},
        h('span', {}, c.question),
        h('span', { class: 'share-bar', style: `width:${Math.round((c.count / named[0].count) * 100)}%`, 'aria-hidden': 'true' }),
        h('b', {}, `${c.count} ${t('von', 'of')} ${c.offered}`)))),
      h('p', { class: 'reason-pattern', style: 'margin:0.6rem 0 0' }, ...[patternText(s.profile)].flat()),
      h('p', { class: 'muted small', style: 'margin:0.3rem 0 0' }, t('„3 von 5“ heißt: Diese Frage stand fünfmal zur Wahl und gab dreimal den Ausschlag. Dass sie zu einem Typ gehört, ist eine Annahme. Sie zählt deshalb nicht zum Gesamtwert.',
        '“3 of 5” means: this question was on offer five times and tipped the scales three times. That it belongs to a type is an assumption, so it does not count towards the total.'))),
    toneQuestions(s),
    rules.length > 0 && h('details', { open: rulesOpen.get(s.key) ?? rules.length <= 5, ontoggle: e => rulesOpen.set(s.key, e.target.open) },
      h('summary', {}, `${t('Deine Wenn-dann-Regeln', 'Your if-then rules')} (${rules.length})`),
      h('ul', { class: 'rules' }, ...rules.map(({ q, rule }) => h('li', {}, h('strong', {}, q.situation ?? q.text),
        ...rule.map(r => h('p', {}, h('em', {}, `${r.when}: `), r.text)))))),
    open > 0 && h('p', { class: 'follow-up-link', style: 'margin:0' }, t(`${open === 1 ? 'Eine Nachfrage dazu ist' : `${open} Nachfragen dazu sind`} noch offen. `, `${open === 1 ? 'One follow-up is' : `${open} follow-ups are`} still open. `),
      s.stored && h('a', { href: `test.html?p=${encodeURIComponent(s.profile.id)}&b=${SHEETS.find(e => e.questions.includes(next)).key}` }, t('Beantworten', 'Answer'))));
}

function verdictCard(s) {
  const result = certainty(s.profile.answers);
  const hints = answerHints(s.profile.answers);
  const choice = choiceText(s.profile, result);
  const order = result.shares.map((share, i) => ({ type: i + 1, share })).filter(e => e.share >= 0.05).sort((a, b) => b.share - a.share);
  return h('article', { class: `card stack verdict-card series-${s.slot + 1}`, 'data-level': result.level },
    cardTitle(s),
    h('p', { class: 'verdict' }, ...[verdictText(result)].flat()),
    choice && h('p', { class: 'verdict-choice', style: 'margin:0' }, ...[choice].flat()),
    ...openPlanBoxes(s),
    patterns(s, result),
    planHistory(s),
    result.level !== 'none' && h('div', {},
      h('h3', {}, t('Liegt vorn in … % der Neuberechnungen', 'Comes first in … % of recalculations')),
      h('ul', { class: 'shares' }, ...order.map(({ type, share }) => h('li', {},
        h('span', {}, typeName(type)),
        h('span', { class: 'share-bar', style: `width:${Math.round(share * 100)}%`, 'aria-hidden': 'true' }),
        h('b', {}, t(`${Math.round(share * 100)} %`, `${Math.round(share * 100)}%`)))))),
    hints.length > 0 && h('div', {},
      h('h3', {}, t('Hinweise zu den Antworten', 'Notes on your answers')),
      h('ul', { class: 'hints' }, ...hints.map(k => h('li', {}, hintText(k))))));
}

function renderValues(series) {
  $('values-card').hidden = series.length === 0;
  if (!series.length) return;

  const compare = series.length > 1;
  const spread = i => {
    const values = series.map(s => s.scores[i].total).filter(v => v !== null).map(Math.round);
    return values.length > 1 ? Math.max(...values) - Math.min(...values) : 0;
  };
  const largest = compare ? Math.max(...TYPES.map((_, i) => spread(i))) : 0;

  $('values').replaceChildren(
    h('thead', {}, h('tr', {},
      h('th', { scope: 'col' }, t('Typ', 'Type')),
      ...series.map(s => h('th', { scope: 'col' }, legendKey(s.slot), s.label)),
      compare && h('th', { scope: 'col' }, t('Abstand', 'Gap')))),
    h('tbody', {},
      ...TYPES.map((_, i) => h('tr', {},
        h('th', { scope: 'row' }, typeName(i + 1)),
        ...series.map(({ scores }) => h('td', {}, show(scores[i].total), h('small', {}, `${show(scores[i].statements)} | ${show(scores[i].pairs)}`))),
        compare && h('td', { class: largest > 0 && spread(i) === largest ? 'is-large' : null }, String(spread(i)))))),
  );

  const box = $('differences');
  box.hidden = !compare;
  if (compare) {
    const top = TYPES.map((_, i) => i + 1).filter(n => spread(n - 1) === largest);
    box.textContent = largest === 0
      ? t('Die ausgewählten Kurven haben überall dieselben Werte.', 'The selected curves have the same values everywhere.')
      : t(`Größter Unterschied: ${largest} ${largest === 1 ? 'Punkt' : 'Punkte'} bei Typ ${listTypes(top)}.`, `Largest difference: ${largest} ${largest === 1 ? 'point' : 'points'} for type ${listTypes(top)}.`);
  }
}

$('btn-compare').addEventListener('click', async () => {
  const files = await pickFiles({ accept: '.zip,.json,application/zip,application/json' });
  let skipped = 0;
  for (const file of files) {
    try {
      const profiles = await readProfiles(file);
      if (!profiles.length) toast(t(`${file.name} enthält kein Profil.`, `${file.name} contains no profile.`), { type: 'error' });
      for (const profile of profiles) {
        // Same file opened twice → one entry.
        const key = `file:${profile.id}:${profile.updatedAt}`;
        if (!loaded.some(e => e.key === key)) {
          // A getter, so that the label follows the language switch.
          const date = () => formatDateTime(profile.updatedAt) || t('unbekannt', 'unknown');
          loaded.push({ key, profile, get label() { return t(`${profile.name} · Datei vom ${date()}`, `${profile.name} · file from ${date()}`); } });
        }
        if (!selected.has(key) && !select(key)) skipped++;
      }
    } catch (err) {
      console.error(err);
      toast(`${file.name}: ${err.message}`, { type: 'error', timeout: 8000 });
    }
  }
  if (skipped) toast(t(`Höchstens ${MAX} Kurven gleichzeitig – ${skipped} nicht angehakt.`, `No more than ${MAX} curves at a time: ${skipped} not ticked.`), { timeout: 5000 });
  render();
});

async function load() {
  stored = sortByUpdate(await db.getAll('profiles'));
  render();
}

onLangChange(() => { buildTypes(); render(); });
buildTypes();

try {
  stored = sortByUpdate(await db.getAll('profiles'));
  const wanted = new URLSearchParams(location.search).get('p');
  // Without a wanted one start with the most recent complete profile, else the latest.
  const start = stored.find(p => p.id === wanted) ?? stored.find(p => progress(p.answers).open === 0) ?? stored[0];
  if (start) {
    const key = `db:${start.id}`;
    select(key);
    for (const e of entries()) if (e.parent === key) select(e.key);
  }
  render();
  db.onChange(load);
} catch (err) {
  console.error(err);
  toast(`${t('Daten konnten nicht geladen werden', 'Data could not be loaded')}: ${err.message}`, { type: 'error', timeout: 8000 });
}
