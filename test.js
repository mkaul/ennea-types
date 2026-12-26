// Questionnaire: test.html?p=<profile id>&b=<key of the page, see sheetsFor()>
// Six pages of statements, four of pairs, the roles (with pages of their own
// for pairs left undecided), one self-check. Every answer is saved immediately
// and can be changed at any time.
import { db } from './lib/db.js';
import { h, toast, confirmDialog } from './lib/ui.js';
import { mountHeaderMenu } from './lib/header-menu.js';
import { registerServiceWorker } from './lib/update.js';
import { setAnswer, setChoice, setRole, removeRole, setRoleAnswer, saveStand } from './lib/profiles.js';
import { SHEETS, PAIRS, PARTS, AGREE_LABELS, PAIR_LABELS } from './lib/items.js';
import { TYPES } from './lib/types.js';
import { NONE, answerOf, progress, nextOpen, candidates, cleanChoice } from './lib/scoring.js';
import {
  MAX_ROLES, ROLE_IDEAS, roleKey, rolesOf, undecidedPairs, roleAnswersOf, roleProgress, openInRoles, sheetsFor, nextOpenInRoles, nextStep,
} from './lib/roles.js';

registerServiceWorker();
mountHeaderMenu({ current: null });

const $ = id => document.getElementById(id);
const id = new URLSearchParams(location.search).get('p');

let profile = null;
let sheet = null;
let lastId = null; // last answered or visited question (or roleKey), for "next open"

const HELP = {
  1: 'Wie gut trifft der Satz auf dich zu, über längere Zeit gesehen? Es gibt keine richtigen oder falschen Antworten.',
  2: 'Was tust oder empfindest du in dieser Lage eher? Könntest du beides wählen, weil es vom Zusammenhang und von deiner Rolle abhängt, zum Beispiel im Beruf anders als in der Familie? Dann wähle bewusst „unentschieden“. Diese Vergleiche kannst du am Ende für einzelne Rollen noch einmal beantworten.',
};

const sheetOf = questionId => SHEETS.find(s => s.questions.some(q => q.id === questionId));
const complete = () => progress(profile.answers).open === 0;

const noneUndecided = () => complete() && undecidedPairs(profile.answers).length === 0;

/** Current pages; the role step is left out when there is nothing to ask. */
const sheets = () => sheetsFor(profile).filter(s => s.key !== 'rollen' || !noneUndecided());
const findSheet = key => sheetsFor(profile).find(s => s.key === key);

function sheetFromUrl() {
  const wanted = findSheet(new URLSearchParams(location.search).get('b'));
  if (wanted) return wanted;
  // Without a page in the URL, continue where something is still open.
  switch (nextStep(profile)) {
    case 'questions': return sheetOf(nextOpen(profile.answers).id);
    case 'role-questions': return nextOpenInRoles(profile).sheet;
    case 'roles': return findSheet('rollen');
    case 'self-check': return findSheet('selbst');
    default: return SHEETS[0];
  }
}

function sheetTitle({ part, role, page, pages }) {
  if (role) return `Schritt 3: Rolle „${role.name}“ · Seite ${page} von ${pages}`;
  const title = `Schritt ${part}: ${PARTS[part - 1].title}`;
  return part <= 2 ? `${title} · Seite ${page} von ${pages}` : title;
}

function forwardLabel() {
  if (sheets().at(-1).key === sheet.key) return 'Zur Auswertung →';
  return sheet.key === 'rollen' && complete() && !rolesOf(profile).length ? 'Ohne Rollen weiter →' : 'Weiter →';
}

function renderSheet() {
  const { part } = sheet;
  $('sheet-title').textContent = sheetTitle(sheet);
  const help = sheet.role
    ? `Denk an dich in der Rolle „${sheet.role.name}“. Was tust oder empfindest du dort eher? Hier stehen nur die Vergleiche, die allgemein unentschieden waren.`
    : HELP[part];
  $('sheet-help').textContent = help ?? '';
  $('sheet-help').hidden = !help;
  if (part === 4) renderSelfCheck();
  else if (sheet.key === 'rollen') renderRoles();
  else $('questions').replaceChildren(...sheet.questions.map(part === 1 ? statementView : pairView));
  $('btn-back').disabled = sheet.key === SHEETS[0].key;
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

// The role step: name some roles, each gets its own pages. The form is built
// once per visit, the rest follows every change (see update()).
function renderRoles() {
  if (!complete() || noneUndecided()) {
    const { open } = progress(profile.answers);
    $('questions').replaceChildren(h('p', { class: 'card', id: 'roles-locked' }, open
      ? `Die Rollen folgen, sobald alle Fragen beantwortet sind. ${openText(open)} noch offen.`
      : 'Du hast keinen Vergleich mit „unentschieden“ beantwortet. Dieser Schritt entfällt.'));
    return;
  }
  const undecided = undecidedPairs(profile.answers);
  const input = h('input', { type: 'text', name: 'role', maxlength: '40', placeholder: 'z.B. Teamleitung', autocomplete: 'off' });
  $('questions').replaceChildren(
    h('div', { class: 'card stack', id: 'roles-intro' },
      h('p', { style: 'margin:0' }, `${undecided.length === 1 ? 'Einen' : undecided.length} von ${PAIRS.length} Vergleichen hast du mit „unentschieden“ beantwortet. Vielleicht verhältst du dich dort je nach Rolle verschieden.`),
      h('p', { style: 'margin:0' }, 'In welchen Rollen bist du unterwegs? Wähle die, in denen du dich unterschiedlich erlebst. Je Rolle beantwortest du nur diese Vergleiche noch einmal. Die Auswertung zeigt dann neben deinem allgemeinen Bild eine eigene Kurve je Rolle.'),
      h('details', {}, h('summary', {}, 'Um diese Situationen geht es'), h('ul', {}, ...undecided.map(q => h('li', {}, q.situation))))),
    h('ul', { id: 'role-list', class: 'profile-list' }),
    h('form', {
      class: 'card stack', id: 'role-form',
      onsubmit: async e => {
        e.preventDefault();
        if (await addRole(input.value)) input.value = '';
      },
    },
    h('div', { id: 'role-ideas', class: 'row' }),
    h('label', { class: 'field' }, h('span', {}, 'Eigene Rolle'), input),
    h('div', { class: 'row' }, h('button', { type: 'submit', class: 'btn' }, 'Rolle hinzufügen'))),
    h('p', { id: 'roles-full', class: 'muted small', style: 'margin:0' }, `Mehr als ${MAX_ROLES} Rollen je Profil sind nicht vorgesehen, damit die Kurven lesbar bleiben.`));
}

const sameName = (a, b) => a.toLocaleLowerCase('de') === b.toLocaleLowerCase('de');

// → usable name, or null after telling why not.
function checkRoleName(text, exceptId = null) {
  const name = text.trim();
  if (!name) return null;
  if (rolesOf(profile).some(r => r.id !== exceptId && sameName(r.name, name))) {
    toast(`Die Rolle „${name}“ gibt es schon.`);
    return null;
  }
  return name;
}

async function addRole(text) {
  const name = checkRoleName(text);
  if (!name || rolesOf(profile).length >= MAX_ROLES) return false;
  await writeRole(crypto.randomUUID(), name);
  return true;
}

function writeRole(roleId, name) {
  profile = { ...profile, roles: { ...profile.roles, [roleId]: name } };
  update();
  return save('Die Rolle', () => setRole(id, roleId, name));
}

async function renameRole(role) {
  const input = h('input', { type: 'text', maxlength: '40', value: role.name, 'aria-label': 'Name der Rolle' });
  if (!await confirmDialog({ title: 'Rolle umbenennen', body: input, confirmLabel: 'Speichern' })) return;
  const name = checkRoleName(input.value, role.id);
  if (name) await writeRole(role.id, name);
}

async function deleteRole(role) {
  const { answered } = roleProgress(profile, role.id);
  const ok = !answered || await confirmDialog({
    title: 'Rolle entfernen?',
    body: `„${role.name}“ und die Antworten dazu werden gelöscht. Deine allgemeinen Antworten bleiben.`,
    confirmLabel: 'Entfernen',
    danger: true,
  });
  if (ok) await save('Die Änderung', () => removeRole(id, role.id));
}

function updateRoles() {
  if (!$('role-list')) return;
  const roles = rolesOf(profile);
  const small = (label, onclick, aria) => h('button', { type: 'button', class: 'btn btn-small', 'aria-label': aria, onclick }, label);
  $('role-list').hidden = roles.length === 0;
  $('role-list').replaceChildren(...roles.map(role => {
    const p = roleProgress(profile, role.id);
    const pages = sheetsFor(profile).filter(s => s.role?.id === role.id);
    const first = pages.find(s => s.questions.some(q => roleAnswersOf(profile, role.id)[q.id] === undefined)) ?? pages[0];
    return h('li', { class: 'card stack' },
      h('div', { class: 'profile-head' },
        h('span', { class: 'profile-name' }, role.name),
        h('span', { class: 'muted small' }, p.open ? `${p.answered} von ${p.total} beantwortet` : '✓ fertig')),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: `btn${p.open ? ' btn-primary' : ''}`, onclick: () => goTo(first.key), 'aria-label': `${role.name}: ${p.open ? 'beantworten' : 'ansehen'}` }, p.open ? 'Beantworten' : 'Ansehen'),
        small('✏️ Umbenennen', () => renameRole(role), `${role.name} umbenennen`),
        small('🗑️ Entfernen', () => deleteRole(role), `${role.name} entfernen`)));
  }));
  const full = roles.length >= MAX_ROLES;
  $('role-form').hidden = full;
  $('roles-full').hidden = !full;
  $('role-ideas').replaceChildren(...ROLE_IDEAS.filter(name => !roles.some(r => sameName(r.name, name)))
    .map(name => h('button', { type: 'button', class: 'btn', onclick: () => addRole(name) }, `+ ${name}`)));
}

const openText = n => (n === 1 ? 'Eine Frage ist' : `${n} Fragen sind`);

// Which portraits are shown depends on the answers, so this page is built
// again whenever it is opened.
function renderSelfCheck() {
  if (!complete()) {
    const { open } = progress(profile.answers);
    $('questions').replaceChildren(h('p', { class: 'card', id: 'self-check-locked' },
      `Der Selbstabgleich beginnt, sobald alle Fragen beantwortet sind. ${openText(open)} noch offen.`));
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
    h('p', { style: 'margin:0' }, 'Diese Beschreibungen liegen nach deinen Antworten nahe. Die Reihenfolge ist zufällig und sagt nichts aus. Lies alle und wähle die, in der du dich am ehesten wiederfindest. Am aufschlussreichsten sind oft die Sätze zu Fixierung und Blockade, die im ersten Moment unangenehm sind.'),
    h('div', { class: 'question-list', role: 'radiogroup', 'aria-label': 'Welche Beschreibung passt am besten?' },
      ...list.map((type, i) => option(type, `Beschreibung ${'ABCDEF'[i]}`,
        h('h3', {}, `Beschreibung ${'ABCDEF'[i]}`), ...TYPES[type - 1].portrait.map(p => h('p', {}, p)),
        h('p', {}, h('strong', {}, 'Fixierung: '), TYPES[type - 1].fixation),
        h('p', {}, h('strong', {}, 'Blockade: '), TYPES[type - 1].block))),
      option(NONE, 'Keine davon passt', h('p', {}, h('strong', {}, 'Keine davon passt.'), ' In der Auswertung findest du alle neun Beschreibungen.'))));
}

// Brings radios, open markers, tabs and the progress bar in line with
// `profile` without rebuilding the page (keeps scroll position and focus).
function update() {
  $('profile-name').textContent = profile.name;
  $('btn-forward').textContent = forwardLabel();
  if (sheet.key === 'rollen') updateRoles();
  const answers = sheet.role ? roleAnswersOf(profile, sheet.role.id) : profile.answers;

  for (const q of sheet.questions) {
    const value = answerOf(answers, q.id);
    const el = $(q.id);
    el.classList.toggle('is-open', value === null);
    for (const input of el.querySelectorAll('input')) input.checked = Number(input.value) === value;
    if (q.situation) {
      el.querySelector('[data-side="left"]').classList.toggle('is-preferred', value !== null && value < 2);
      el.querySelector('[data-side="right"]').classList.toggle('is-preferred', value !== null && value > 2);
    }
  }

  const p = progress(profile.answers);
  const chosen = cleanChoice(profile.choice) !== null;
  const roles = rolesOf(profile);
  const roleOpen = p.open ? 0 : openInRoles(profile);
  $('progress-percent').textContent = `${p.percent} % fertig`;
  $('progress-counts').textContent = p.open
    ? `${p.answered} von ${p.total} beantwortet · ${p.open} offen`
    : `alle ${p.total} Fragen beantwortet${roleOpen ? ` · in Rollen ${roleOpen} offen` : ''}${chosen ? '' : ' · Selbstabgleich offen'}`;
  const meter = $('progress-meter');
  meter.classList.toggle('is-complete', p.open === 0);
  meter.firstElementChild.style.width = `${p.percent}%`;
  meter.setAttribute('aria-valuenow', p.percent);
  meter.setAttribute('aria-valuetext', `${p.percent} %, ${p.open} Fragen offen`);
  $('btn-next-open').disabled = p.open + roleOpen === 0;

  $('sheet-tabs').replaceChildren(...PARTS.map(part => {
    const pp = progress(profile.answers, part.questions);
    let done = pp.open === 0;
    let state = `${pp.answered}/${pp.total}`;
    if (part.nr === 3) {
      done = p.open === 0 && roles.length > 0 && !noneUndecided() && roleOpen === 0;
      state = p.open ? 'offen' : noneUndecided() ? 'entfällt' : roles.length ? `${roleOpen} offen` : 'freiwillig';
    } else if (part.nr === 4) {
      done = chosen && p.open === 0;
      state = 'offen';
    }
    if (done) state = '✓ fertig';
    return h('button', {
      type: 'button',
      class: `btn sheet-tab${done ? ' is-complete' : ''}`,
      'aria-current': part.nr === sheet.part ? 'true' : null,
      'aria-label': `Schritt ${part.nr}, ${part.title}: ${state}`,
      onclick: () => goTo(firstPageOf(part).key),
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
  const { role } = sheet;
  if (role) {
    const key = roleKey(role.id, questionId);
    lastId = key;
    profile = { ...profile, roleAnswers: { ...profile.roleAnswers, [key]: value } };
    update();
    return save('Die Antwort', () => setRoleAnswer(id, role.id, questionId, value));
  }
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

function goTo(key, { push = true, scroll = true } = {}) {
  const target = findSheet(key);
  if (!target) return;
  sheet = target;
  const all = sheets();
  const before = all[all.findIndex(s => s.key === key) - 1];
  const last = before?.questions.at(-1)?.id ?? null;
  lastId = last && before.role ? roleKey(before.role.id, last) : last;
  // History entries make the browser's back button go back a page.
  if (push) history.pushState(null, '', `?p=${encodeURIComponent(id)}&b=${encodeURIComponent(key)}`);
  renderSheet();
  if (scroll) window.scrollTo(0, 0);
}

function jumpToOpen() {
  let q = nextOpen(profile.answers, lastId);
  let target = q && sheetOf(q.id);
  let key = q?.id;
  if (!q) {
    const next = nextOpenInRoles(profile, lastId);
    if (!next) return;
    ({ sheet: target, q, key } = next);
  }
  if (target.key !== sheet.key) goTo(target.key, { scroll: false });
  lastId = key;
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
  if (!profile || !sheet) return;
  // Pages of a role vanish with the role or with changed general answers.
  const current = findSheet(sheet.key);
  if (!current) goTo('rollen', { push: false });
  else if (current.role && (current.role.name !== sheet.role.name || current.pages !== sheet.pages
    || current.questions.some((q, i) => q !== sheet.questions[i]))) goTo(current.key, { push: false });
  else update();
}

// Neighbour in the current order of pages, or undefined at either end.
function neighbour(step) {
  const all = sheets();
  const i = all.findIndex(s => s.key === sheet.key);
  // The left-out role step can still be opened by its tab.
  if (i < 0) return step < 0 ? all.findLast(s => s.part === 2) : all.find(s => s.part === 4);
  return all[i + step];
}

$('btn-back').addEventListener('click', () => goTo(neighbour(-1)?.key));
$('btn-forward').addEventListener('click', () => {
  const next = neighbour(1);
  if (next) goTo(next.key);
  else location.href = `auswertung.html?p=${encodeURIComponent(id)}`;
});
$('btn-next-open').addEventListener('click', jumpToOpen);
$('btn-save').addEventListener('click', () => saveStand(id));
addEventListener('popstate', () => { if (profile) goTo(sheetFromUrl().key, { push: false }); });

try {
  if (id) await reload();
  else $('missing').hidden = false;
  if (profile) {
    goTo(sheetFromUrl().key, { push: false, scroll: false });
    // Pin the page in the URL: coming "back" to this entry must not pick the
    // first page with open questions again.
    history.replaceState(null, '', `?p=${encodeURIComponent(id)}&b=${encodeURIComponent(sheet.key)}`);
    db.onChange(reload);
  }
} catch (err) {
  console.error(err);
  toast(`Daten konnten nicht geladen werden: ${err.message}`, { type: 'error', timeout: 8000 });
}
