// Questionnaire: test.html?p=<profile id>&b=<page 1..11>
// Six pages of statements, four of pairs, one self-check. Every answer is
// saved immediately and can be changed at any time.
import { db } from './lib/db.js';
import { h, toast } from './lib/ui.js';
import { mountHeaderMenu } from './lib/header-menu.js';
import { registerServiceWorker } from './lib/update.js';
import { setAnswer, setChoice, saveStand } from './lib/profiles.js';
import { SHEETS, PARTS, AGREE_LABELS, PAIR_LABELS } from './lib/items.js';
import { TYPES } from './lib/types.js';
import { NONE, answerOf, progress, nextOpen, candidates, cleanChoice } from './lib/scoring.js';

registerServiceWorker();
mountHeaderMenu({ current: null });

const $ = id => document.getElementById(id);
const id = new URLSearchParams(location.search).get('p');

let profile = null;
let sheet = null;
let lastId = null; // last answered or visited question, for "next open"

const SELF_CHECK = SHEETS.at(-1);
const HELP = {
  1: 'Wie gut trifft der Satz auf dich zu, über längere Zeit gesehen? Es gibt keine richtigen oder falschen Antworten.',
  2: 'Was tust oder empfindest du in dieser Lage eher? Wähle „unentschieden“ nur, wenn dir auch nach kurzem Überlegen keine Seite näher liegt.',
};

const sheetOf = questionId => SHEETS.find(s => s.questions.some(q => q.id === questionId));
const complete = () => progress(profile.answers).open === 0;

function sheetFromUrl() {
  const b = Number(new URLSearchParams(location.search).get('b'));
  // Without a page in the URL, continue where something is still open.
  if (SHEETS[b - 1]) return SHEETS[b - 1];
  const open = nextOpen(profile.answers);
  if (open) return sheetOf(open.id);
  return cleanChoice(profile.choice) === null ? SELF_CHECK : SHEETS[0];
}

function renderSheet() {
  const { part } = sheet;
  $('sheet-title').textContent = part === 3
    ? 'Schritt 3: Selbstabgleich'
    : `Schritt ${part}: ${PARTS[part - 1].title} · Seite ${sheet.page} von ${sheet.pages}`;
  $('sheet-help').textContent = HELP[part] ?? '';
  $('sheet-help').hidden = part === 3;
  if (part === 3) renderSelfCheck();
  else $('questions').replaceChildren(...sheet.questions.map(part === 1 ? statementView : pairView));
  $('btn-back').disabled = sheet.nr === 1;
  $('btn-forward').textContent = sheet === SELF_CHECK ? 'Zur Auswertung →' : 'Weiter →';
  update();
}

function radio(q, value, label, text) {
  return h('label', { title: label },
    h('input', {
      type: 'radio', name: q.id, value: String(value), 'aria-label': label,
      onchange: () => answer(q.id, value),
    }),
    h('span', { 'aria-hidden': 'true' }, text));
}

function statementView(q) {
  return h('fieldset', { class: 'card question', id: q.id, tabindex: '-1' },
    h('legend', {}, h('span', { class: 'question-nr' }, `${q.nr}.`), h('span', {}, q.text)),
    h('div', { class: 'scale' }, ...AGREE_LABELS.map((label, value) => radio(q, value, label, ['––', '–', '○', '+', '++'][value]))),
    h('div', { class: 'scale-ends', 'aria-hidden': 'true' }, h('span', {}, AGREE_LABELS[0]), h('span', {}, AGREE_LABELS.at(-1))));
}

function pairView(q) {
  return h('fieldset', { class: 'card question', id: q.id, tabindex: '-1' },
    h('legend', { class: 'sr-only' }, `Vergleich ${q.nr}: ${q.situation} Erster Satz: ${q.left.text} Zweiter Satz: ${q.right.text}`),
    h('p', { class: 'pair-situation', 'aria-hidden': 'true' }, q.situation),
    h('div', { class: 'pair-texts', 'aria-hidden': 'true' }, h('p', { 'data-side': 'left' }, q.left.text), h('p', { 'data-side': 'right' }, q.right.text)),
    h('div', { class: 'scale scale-pair' }, ...PAIR_LABELS.map((label, value) => radio(q, value, label, ['klar links', 'eher links', 'unent\u00ADschieden', 'eher rechts', 'klar rechts'][value]))));
}

// Which portraits are shown depends on the answers, so this page is built
// again whenever it is opened.
function renderSelfCheck() {
  if (!complete()) {
    const { open } = progress(profile.answers);
    $('questions').replaceChildren(h('p', { class: 'card', id: 'self-check-locked' },
      `Der Selbstabgleich beginnt, sobald alle Fragen beantwortet sind. ${open === 1 ? 'Eine Frage ist' : `${open} Fragen sind`} noch offen.`));
    return;
  }
  const current = cleanChoice(profile.choice);
  const list = candidates(profile.answers, id);
  // An earlier choice stays visible even if later corrections changed the list.
  if (current !== null && current !== NONE && !list.includes(current)) list.push(current);
  const option = (value, label, ...content) => h('label', { class: 'card choice' },
    h('input', { type: 'radio', name: 'choice', value: String(value), checked: current === value, 'aria-label': label, onchange: () => choose(value) }),
    h('div', {}, ...content));
  $('questions').replaceChildren(
    h('p', { style: 'margin:0' }, 'Diese Beschreibungen liegen nach deinen Antworten nahe. Die Reihenfolge ist zufällig und sagt nichts aus. Lies alle und wähle die, in der du dich am ehesten wiederfindest, auch in den weniger schmeichelhaften Sätzen.'),
    h('div', { class: 'question-list', role: 'radiogroup', 'aria-label': 'Welche Beschreibung passt am besten?' },
      ...list.map((type, i) => option(type, `Beschreibung ${'ABCDEF'[i]}`,
        h('h3', {}, `Beschreibung ${'ABCDEF'[i]}`), ...TYPES[type - 1].portrait.map(p => h('p', {}, p)))),
      option(NONE, 'Keine davon passt', h('p', {}, h('strong', {}, 'Keine davon passt.'), ' In der Auswertung findest du alle neun Beschreibungen.'))));
}

// Brings radios, open markers, tabs and the progress bar in line with
// `profile` without rebuilding the page (keeps scroll position and focus).
function update() {
  $('profile-name').textContent = profile.name;

  for (const q of sheet.questions) {
    const value = answerOf(profile.answers, q.id);
    const el = $(q.id);
    el.classList.toggle('is-open', value === null);
    for (const input of el.querySelectorAll('input')) input.checked = Number(input.value) === value;
    if (sheet.part === 2) {
      el.querySelector('[data-side="left"]').classList.toggle('is-preferred', value !== null && value < 2);
      el.querySelector('[data-side="right"]').classList.toggle('is-preferred', value !== null && value > 2);
    }
  }

  const p = progress(profile.answers);
  const chosen = cleanChoice(profile.choice) !== null;
  $('progress-percent').textContent = `${p.percent} % fertig`;
  $('progress-counts').textContent = p.open
    ? `${p.answered} von ${p.total} beantwortet · ${p.open} offen`
    : `alle ${p.total} Fragen beantwortet${chosen ? '' : ' · Selbstabgleich offen'}`;
  const meter = $('progress-meter');
  meter.classList.toggle('is-complete', p.open === 0);
  meter.firstElementChild.style.width = `${p.percent}%`;
  meter.setAttribute('aria-valuenow', p.percent);
  meter.setAttribute('aria-valuetext', `${p.percent} %, ${p.open} Fragen offen`);
  $('btn-next-open').disabled = p.open === 0;

  $('sheet-tabs').replaceChildren(...PARTS.map(part => {
    const pp = progress(profile.answers, part.questions);
    const done = part.nr === 3 ? chosen && p.open === 0 : pp.open === 0;
    const state = done ? '✓ fertig' : part.nr === 3 ? 'offen' : `${pp.answered}/${pp.total}`;
    return h('button', {
      type: 'button',
      class: `btn sheet-tab${done ? ' is-complete' : ''}`,
      'aria-current': part.nr === sheet.part ? 'true' : null,
      'aria-label': `Schritt ${part.nr}, ${part.title}: ${state}`,
      onclick: () => goTo(firstPageOf(part).nr),
    }, h('span', {}, part.title), h('small', {}, state));
  }));
}

// A tab leads to the first page of its part that still has open questions.
function firstPageOf(part) {
  const pages = SHEETS.filter(s => s.part === part.nr);
  return pages.find(s => progress(profile.answers, s.questions).open > 0) ?? pages[0];
}

async function save(what, write) {
  try {
    await write();
  } catch (err) {
    console.error(err);
    toast(`${what} wurde NICHT gespeichert: ${err.message}`, { type: 'error', timeout: 8000 });
    reload();
  }
}

function answer(questionId, value) {
  lastId = questionId;
  // Reflect the click at once; the database write follows.
  profile = { ...profile, answers: { ...profile.answers, [questionId]: value } };
  update();
  return save('Die Antwort', () => setAnswer(id, questionId, value));
}

function choose(value) {
  profile = { ...profile, choice: value };
  update();
  return save('Die Auswahl', () => setChoice(id, value));
}

function goTo(nr, { push = true, scroll = true } = {}) {
  if (!SHEETS[nr - 1]) return;
  sheet = SHEETS[nr - 1];
  lastId = SHEETS[nr - 2]?.questions.at(-1)?.id ?? null;
  // History entries make the browser's back button go back a page.
  if (push) history.pushState(null, '', `?p=${encodeURIComponent(id)}&b=${nr}`);
  renderSheet();
  if (scroll) window.scrollTo(0, 0);
}

function jumpToOpen() {
  const q = nextOpen(profile.answers, lastId);
  if (!q) return;
  const target = sheetOf(q.id);
  if (target !== sheet) goTo(target.nr, { scroll: false });
  lastId = q.id;
  const el = $(q.id);
  el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  el.focus({ preventScroll: true });
  el.classList.add('is-flash');
  setTimeout(() => el.classList.remove('is-flash'), 1500);
}

// The record may change elsewhere (import, another tab, deletion).
async function reload() {
  profile = (await db.get('profiles', id)) || null;
  $('missing').hidden = !!profile;
  $('test').hidden = !profile;
  if (profile && sheet) update();
}

$('btn-back').addEventListener('click', () => goTo(sheet.nr - 1));
$('btn-forward').addEventListener('click', () => {
  if (sheet.nr < SHEETS.length) goTo(sheet.nr + 1);
  else location.href = `auswertung.html?p=${encodeURIComponent(id)}`;
});
$('btn-next-open').addEventListener('click', jumpToOpen);
$('btn-save').addEventListener('click', () => saveStand(id));
addEventListener('popstate', () => { if (profile) goTo(sheetFromUrl().nr, { push: false }); });

try {
  if (id) await reload();
  else $('missing').hidden = false;
  if (profile) {
    goTo(sheetFromUrl().nr, { push: false, scroll: false });
    // Pin the page in the URL: coming "back" to this entry must not pick the
    // first page with open questions again.
    history.replaceState(null, '', `?p=${encodeURIComponent(id)}&b=${sheet.nr}`);
    db.onChange(reload);
  }
} catch (err) {
  console.error(err);
  toast(`Daten konnten nicht geladen werden: ${err.message}`, { type: 'error', timeout: 8000 });
}
