// Questionnaire: test.html?p=<profile id>&b=<key of the page>
// Six pages of statements, four of pairs, one self-check. "It depends" in a
// pair opens a short follow-up in the same card (lib/conditions.js). Every
// answer is saved immediately and can be changed at any time.
import { db } from './lib/db.js';
import { h, toast, confirmDialog } from './lib/ui.js';
import { mountHeaderMenu } from './lib/header-menu.js';
import { registerServiceWorker } from './lib/update.js';
import { setAnswer, setChoice, setCondition, setRole, removeRole, setRoleAnswer, saveStand } from './lib/profiles.js';
import { SHEETS, PARTS, AGREE_LABELS, PAIR_LABELS } from './lib/items.js';
import { TYPES } from './lib/types.js';
import { NONE, UNDECIDED, answerOf, progress, nextOpen, candidates, cleanChoice, shuffled } from './lib/scoring.js';
import {
  OTHER_REASONS, conditionsFor, MAX_ROLES, ROLE_IDEAS, roleKey, rolesOf, roleAnswer, conditionOf, isResolved, openFollowUps, nextFollowUp, nextStep, whenText, ruleOf,
} from './lib/conditions.js';

registerServiceWorker();
mountHeaderMenu({ current: null });

const $ = id => document.getElementById(id);
const id = new URLSearchParams(location.search).get('p');

let profile = null;
let sheet = null;
const editing = new Set(); // pairs whose finished follow-up is open again
let lastId = null; // last answered or visited question, for "next open"

const SELF_CHECK = SHEETS.at(-1);
const HELP = {
  1: 'Wie gut trifft der Satz auf dich zu, über längere Zeit gesehen? Es gibt keine richtigen oder falschen Antworten.',
  2: 'Was tust oder empfindest du in dieser Lage eher? Hängt es von etwas ab, zum Beispiel von deiner Kraft, von der Person oder von deiner Rolle? Dann wähle „kommt darauf an“. Die App fragt gleich nach, wovon. Meist genügt zweimal Antippen, und du kannst die Nachfrage auslassen.',
};

const sheetOf = questionId => SHEETS.find(s => s.questions.some(q => q.id === questionId));
const complete = () => progress(profile.answers).open === 0;

function sheetFromUrl() {
  const b = new URLSearchParams(location.search).get('b');
  const wanted = SHEETS.find(s => s.key === b);
  if (wanted) return wanted;
  // Without a page in the URL, continue where something is still open.
  switch (nextStep(profile)) {
    case 'questions': return sheetOf(nextOpen(profile.answers).id);
    case 'follow-ups': return sheetOf(nextFollowUp(profile).id);
    case 'self-check': return SELF_CHECK;
    default: return SHEETS[0];
  }
}

function renderSheet() {
  const { part } = sheet;
  $('sheet-title').textContent = `Schritt ${part}: ${PARTS[part - 1].title}${part < 3 ? ` · Seite ${sheet.page} von ${sheet.pages}` : ''}`;
  $('sheet-help').textContent = HELP[part] ?? '';
  $('sheet-help').hidden = part === 3;
  editing.clear();
  if (part === 3) renderSelfCheck();
  else $('questions').replaceChildren(...sheet.questions.map(part === 1 ? statementView : pairView));
  $('btn-back').disabled = sheet === SHEETS[0];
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
    h('div', { class: 'scale scale-pair' }, ...PAIR_LABELS.map((label, value) => radio(q, value, label, ['klar links', 'eher links', 'kommt darauf an', 'eher rechts', 'klar rechts'][value]))),
    h('div', { class: 'follow-up', hidden: true }));
}

// ── Follow-up to "it depends" ───────────────────────────────────────────────
// Two taps: what decides, and which side applies then. Afterwards it folds
// into one sentence. Roles: one side per role, so nothing is asked again.

const pressable = (label, key, pressed, onclick, extra = {}) => h('button', {
  type: 'button', class: 'btn btn-option', 'data-key': key, 'aria-pressed': String(pressed), onclick, ...extra,
}, label);

function followUpView(q) {
  const c = conditionOf(profile, q.id);
  const resolved = isResolved(profile, q.id);
  if (resolved && !editing.has(q.id)) {
    const rule = ruleOf(profile, q);
    return [h('div', { class: 'follow-up-rule' },
      h('div', {}, ...(rule.length ? rule.map(r => h('p', {}, h('strong', {}, `${r.when}: `), r.text)) : [h('p', {}, 'Keine der beiden Seiten passt.')])),
      h('button', { type: 'button', class: 'btn btn-small', 'data-key': 'edit', 'aria-label': 'Bedingung ändern', onclick: () => { editing.add(q.id); update(); } }, 'Ändern'))];
  }
  // Mixed, but always the same for this profile: no type gains from standing first.
  const offered = shuffled(conditionsFor(q), `${id}${q.id}`);
  const button = (label, r) => pressable(label, r.id, c?.reason === r.id, () => chooseReason(q, r.id));
  return [
    h('p', { class: 'follow-up-title' }, 'Es kommt darauf an, ob …'),
    h('div', { class: 'reasons', role: 'group', 'aria-label': 'Es kommt darauf an, ob …' }, ...offered.map(r => button(`… ${r.text}`, r))),
    h('div', { class: 'row', role: 'group', 'aria-label': 'Oder' }, h('span', { class: 'muted small' }, 'Oder:'), ...OTHER_REASONS.map(r => button(r.label, r))),
    c?.reason === 'rolle' ? rolesView(q) : c && c.reason !== 'keine' ? directionView(q, c) : null,
    resolved && h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn btn-small', 'data-key': 'done', onclick: () => { editing.delete(q.id); update(); } }, 'Fertig')),
  ];
}

function directionView(q, c) {
  const own = c.reason === 'anderes' && h('input', {
    type: 'text', maxlength: '120', value: c.text, placeholder: '… ich ausgeschlafen bin', autocomplete: 'off', 'data-key': 'text',
    onchange: e => writeCondition(q, withText(e.target.value)),
  });
  const current = () => ({ ...profile.conditions?.[q.id], reason: c.reason });
  // Other words may no longer be favourable or unfavourable: judge them anew.
  const withText = value => {
    const { tone, ...rest } = current();
    const text = value.trim();
    return { ...rest, text, ...(tone && text === rest.text ? { tone } : {}) };
  };
  const choose = then => {
    editing.delete(q.id);
    writeCondition(q, { ...(own ? withText(own.value) : current()), then });
  };
  return h('div', { class: 'stack' },
    own && h('label', { class: 'field' }, h('span', {}, 'Es kommt darauf an, ob …'), own),
    h('p', { style: 'margin:0' }, h('strong', {}, own ? 'Trifft das zu' : whenText(c, q)), ', dann eher … (sonst gilt die andere Seite)'),
    sides(c.then, choose, 'then'));
}

const sides = (value, choose, key, name = '') => h('div', { class: 'sides', role: 'group', 'aria-label': name || 'Welche Seite gilt dann?' },
  pressable('← links', `${key}-0`, value !== null && value < UNDECIDED, () => choose(0)),
  pressable('rechts →', `${key}-4`, value !== null && value > UNDECIDED, () => choose(4)));

function rolesView(q) {
  const roles = rolesOf(profile);
  const input = h('input', { type: 'text', maxlength: '40', placeholder: 'Andere Rolle, z.B. Teamleitung', autocomplete: 'off', 'aria-label': 'Andere Rolle', 'data-key': 'role-name' });
  const add = async name => { if (await addRole(name)) input.value = ''; };
  return h('div', { class: 'stack' },
    h('p', { style: 'margin:0' }, roles.length ? 'In welcher Rolle eher links, in welcher eher rechts?' : 'Um welche Rollen geht es? Du brauchst sie nur einmal anzulegen.'),
    ...roles.map(r => {
      const value = roleAnswer(profile, r.id, q.id);
      // A second tap takes the choice back.
      return h('div', { class: 'role-row' }, h('span', {}, r.name),
        sides(value, v => writeRoleAnswer(q, r.id, value !== null && Math.sign(value - UNDECIDED) === Math.sign(v - UNDECIDED) ? UNDECIDED : v), r.id, r.name));
    }),
    roles.length < MAX_ROLES && h('div', { class: 'row' }, ...ROLE_IDEAS.filter(name => !roles.some(r => sameName(r.name, name)))
      .map(name => h('button', { type: 'button', class: 'btn btn-option', 'data-key': `idea-${name}`, onclick: () => add(name) }, `+ ${name}`))),
    roles.length < MAX_ROLES && h('form', { class: 'row', onsubmit: e => { e.preventDefault(); add(input.value); } },
      h('div', { class: 'grow' }, input), h('button', { type: 'submit', class: 'btn', 'data-key': 'role-add' }, 'Hinzufügen')),
    roles.length > 0 && h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn btn-small', 'data-key': 'manage', onclick: manageRoles }, '✏️ Rollen umbenennen oder entfernen')));
}

function chooseReason(q, reason) {
  // Several roles can follow, so that part stays open until "Fertig".
  if (reason === 'rolle') editing.add(q.id);
  else if (reason === 'keine') editing.delete(q.id);
  const before = conditionOf(profile, q.id);
  if (before?.reason === reason && profile.conditions?.[q.id]) return update();
  return writeCondition(q, { reason });
}

function writeCondition(q, condition) {
  profile = { ...profile, conditions: { ...profile.conditions, [q.id]: condition } };
  update();
  return save('Die Bedingung', () => setCondition(id, q.id, condition));
}

function writeRoleAnswer(q, roleId, value) {
  editing.add(q.id);
  profile = { ...profile, roleAnswers: { ...profile.roleAnswers, [roleKey(roleId, q.id)]: value } };
  update();
  return save('Die Antwort', () => setRoleAnswer(id, roleId, q.id, value));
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

async function manageRoles() {
  const rows = rolesOf(profile).map(role => ({
    role,
    name: h('input', { type: 'text', maxlength: '40', value: role.name, 'aria-label': `Name der Rolle ${role.name}` }),
    remove: h('input', { type: 'checkbox', 'aria-label': `${role.name} entfernen` }),
  }));
  const ok = await confirmDialog({
    title: 'Rollen dieses Profils',
    body: h('div', { class: 'stack' },
      ...rows.map(r => h('div', { class: 'role-edit' }, r.name, h('label', { class: 'check' }, r.remove, h('span', {}, 'entfernen')))),
      h('p', { class: 'muted small', style: 'margin:0' }, 'Entfernte Rollen werden mit allen Antworten dazu gelöscht. Deine übrigen Antworten bleiben.')),
    confirmLabel: 'Speichern',
  });
  if (!ok) return;
  for (const { role, name, remove } of rows) {
    if (remove.checked) await save('Die Änderung', () => removeRole(id, role.id));
    else if (name.value.trim() !== role.name) {
      const checked = checkRoleName(name.value, role.id);
      if (checked) await writeRole(role.id, checked);
    }
  }
  await reload();
}

// Rebuilt only when something in it changed, so that typing and focus survive
// other updates. The own words are left out: they are saved on leaving the
// field, and a rebuild would then swallow the tap that caused it.
function updateFollowUp(q, box) {
  const open = answerOf(profile.answers, q.id) === UNDECIDED;
  const c = conditionOf(profile, q.id);
  const state = open ? JSON.stringify([c?.reason, c?.then, editing.has(q.id), rolesOf(profile).map(r => [r.id, r.name, roleAnswer(profile, r.id, q.id)])]) : '';
  if (box.dataset.state === state) return;
  const focused = box.contains(document.activeElement) ? document.activeElement.dataset.key : null;
  box.dataset.state = state;
  box.hidden = !open;
  box.classList.toggle('is-resolved', open && isResolved(profile, q.id) && !editing.has(q.id));
  box.replaceChildren(...(open ? followUpView(q) : []).filter(Boolean));
  if (focused) (box.querySelector(`[data-key="${CSS.escape(focused)}"]`) ?? box.querySelector('[data-key]'))?.focus({ preventScroll: true });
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

  for (const q of sheet.questions) {
    const value = answerOf(profile.answers, q.id);
    const el = $(q.id);
    el.classList.toggle('is-open', value === null);
    for (const input of el.querySelectorAll('.scale input')) input.checked = Number(input.value) === value;
    if (q.situation) {
      el.querySelector('[data-side="left"]').classList.toggle('is-preferred', value !== null && value < 2);
      el.querySelector('[data-side="right"]').classList.toggle('is-preferred', value !== null && value > 2);
      updateFollowUp(q, el.querySelector('.follow-up'));
    }
  }

  const p = progress(profile.answers);
  const chosen = cleanChoice(profile.choice) !== null;
  const followUps = openFollowUps(profile).length;
  const followUpText = followUps ? ` · ${followUps === 1 ? '1 Nachfrage' : `${followUps} Nachfragen`} offen` : '';
  $('progress-percent').textContent = `${p.percent} % fertig`;
  $('progress-counts').textContent = p.open
    ? `${p.answered} von ${p.total} beantwortet · ${p.open} offen${followUpText}`
    : `alle ${p.total} Fragen beantwortet${followUpText}${chosen ? '' : ' · Selbstabgleich offen'}`;
  const meter = $('progress-meter');
  meter.classList.toggle('is-complete', p.open === 0);
  meter.firstElementChild.style.width = `${p.percent}%`;
  meter.setAttribute('aria-valuenow', p.percent);
  meter.setAttribute('aria-valuetext', `${p.percent} %, ${p.open} Fragen offen`);
  $('btn-next-open').disabled = p.open + followUps === 0;

  $('sheet-tabs').replaceChildren(...PARTS.map(part => {
    const pp = progress(profile.answers, part.questions);
    const done = part.nr === 3 ? chosen && p.open === 0 : pp.open === 0;
    const state = done ? '✓ fertig' : part.nr === 3 ? 'offen' : `${pp.answered}/${pp.total}`;
    return h('button', {
      type: 'button',
      class: `btn sheet-tab${done ? ' is-complete' : ''}`,
      'aria-current': part.nr === sheet.part ? 'true' : null,
      'aria-label': `Schritt ${part.nr}, ${part.title}: ${state}`,
      onclick: () => goTo(firstPageOf(part)),
    }, h('span', {}, part.title), h('small', {}, state));
  }));
}

// A tab leads to the first page of its part that still has something open.
function firstPageOf(part) {
  const pages = SHEETS.filter(s => s.part === part.nr);
  const followUps = new Set(openFollowUps(profile));
  return pages.find(s => progress(profile.answers, s.questions).open > 0) ?? pages.find(s => s.questions.some(q => followUps.has(q))) ?? pages[0];
}

// Own writes on their way to the database. Until they are done, `profile` is
// ahead of the stored record, and reloading would undo the latest taps.
let pending = 0;

async function save(what, write) {
  pending++;
  try {
    await write();
  } catch (err) {
    console.error(err);
    toast(`${what} wurde NICHT gespeichert: ${err.message}`, { type: 'error', timeout: 8000 });
  }
  pending--;
  await reload();
}

function answer(questionId, value) {
  lastId = questionId;
  // Reflect the click at once; the database write follows.
  profile = { ...profile, answers: { ...profile.answers, [questionId]: value } };
  update();
  const followUp = $(questionId)?.querySelector('.follow-up:not([hidden], .is-resolved)');
  followUp?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  return save('Die Antwort', () => setAnswer(id, questionId, value));
}

function choose(value) {
  profile = { ...profile, choice: value };
  update();
  return save('Die Auswahl', () => setChoice(id, value));
}

function goTo(target, { push = true, scroll = true } = {}) {
  if (!target) return;
  sheet = target;
  lastId = SHEETS[SHEETS.indexOf(sheet) - 1]?.questions.at(-1)?.id ?? null;
  // History entries make the browser's back button go back a page.
  if (push) history.pushState(null, '', `?p=${encodeURIComponent(id)}&b=${sheet.key}`);
  renderSheet();
  if (scroll) window.scrollTo(0, 0);
}

function jumpToOpen() {
  const q = nextOpen(profile.answers, lastId) ?? nextFollowUp(profile, lastId);
  if (!q) return;
  if (sheetOf(q.id) !== sheet) goTo(sheetOf(q.id), { scroll: false });
  lastId = q.id;
  const el = $(q.id);
  el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  el.focus({ preventScroll: true });
  el.classList.add('is-flash');
  setTimeout(() => el.classList.remove('is-flash'), 1500);
}

// The record may change elsewhere (import, another tab, deletion).
async function reload() {
  if (pending) return;
  const record = (await db.get('profiles', id)) || null;
  if (pending) return; // save() comes back here
  profile = record;
  $('missing').hidden = !!profile;
  $('test').hidden = !profile;
  if (profile && sheet) update();
}

$('btn-back').addEventListener('click', () => goTo(SHEETS[SHEETS.indexOf(sheet) - 1]));
$('btn-forward').addEventListener('click', () => {
  if (sheet !== SELF_CHECK) goTo(SHEETS[SHEETS.indexOf(sheet) + 1]);
  else location.href = `auswertung.html?p=${encodeURIComponent(id)}`;
});
$('btn-next-open').addEventListener('click', jumpToOpen);
$('btn-save').addEventListener('click', () => saveStand(id));
addEventListener('popstate', () => { if (profile) goTo(sheetFromUrl(), { push: false }); });

try {
  if (id) await reload();
  else $('missing').hidden = false;
  if (profile) {
    goTo(sheetFromUrl(), { push: false, scroll: false });
    // Pin the page in the URL: coming "back" to this entry must not pick the
    // first page with open questions again.
    history.replaceState(null, '', `?p=${encodeURIComponent(id)}&b=${sheet.key}`);
    db.onChange(reload);
  }
} catch (err) {
  console.error(err);
  toast(`Daten konnten nicht geladen werden: ${err.message}`, { type: 'error', timeout: 8000 });
}
