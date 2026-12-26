// Result page: auswertung.html[?p=<profile id>]
// Overlays up to six curves and says for each how clear it is. A curve is a
// profile (stored or opened from a file) or one of its roles.
import { db } from './lib/db.js';
import { h, toast, formatDateTime } from './lib/ui.js';
import { mountHeaderMenu } from './lib/header-menu.js';
import { registerServiceWorker } from './lib/update.js';
import { pickFiles } from './lib/files.js';
import { readProfiles, sortByUpdate } from './lib/profiles.js';
import { TYPES, TYPE_NAMES } from './lib/types.js';
import { NONE, score, progress, certainty, answerHints, cleanChoice } from './lib/scoring.js';
import { rolesOf, roleProgress, roleShifts, answersInRole, undecidedPairs } from './lib/roles.js';
import { PAIRS } from './lib/items.js';
import { renderRadar, legendKey, signed, SERIES_STYLES } from './lib/radar.js';

registerServiceWorker();
mountHeaderMenu({ current: 'result' });

const $ = id => document.getElementById(id);
const MAX = SERIES_STYLES.length;

const HINTS = {
  uniform: 'Fast alle Aussagen haben dieselbe Antwort. Daraus lässt sich kein Muster ablesen.',
  middle: 'Mindestens die Hälfte der Aussagen steht auf „teils, teils“. Das Profil fällt dadurch flach aus.',
  agreeing: 'Auch gegensätzlichen Aussagen wurde meist zugestimmt. Der Vergleich der Typen bleibt fair, das Ergebnis ist aber unschärfer.',
  disagreeing: 'Auch gegensätzliche Aussagen wurden meist abgelehnt. Der Vergleich der Typen bleibt fair, das Ergebnis ist aber unschärfer.',
  undecided: 'Mindestens ein Drittel der Vergleiche ist unentschieden. Das allgemeine Bild fällt dadurch flacher aus. Mehr sagen hier die Kurven einzelner Rollen.',
  side: 'Bei den Vergleichen wurde fast immer dieselbe Seite gewählt. Der zweite Schritt sagt deshalb wenig aus.',
  parts: 'Aussagen und Vergleiche zeichnen verschiedene Bilder. Verlass dich hier eher auf die Beschreibungen als auf die Zahlen.',
};

let stored = [];
const loaded = []; // opened from files, never written to the database
// key → colour slot. A profile keeps its colour while it stays selected.
const selected = new Map();

const typeName = t => `${t} · ${TYPE_NAMES[t - 1]}`;
const show = v => (v === null ? '–' : String(Math.round(v)));

const roleEntryKey = (key, role) => `${key}#${role.id}`;

// A profile is followed by its roles, as long as there is something to ask
// them (pairs that are undecided in general).
const entries = () => [
  ...stored.map(p => ({ key: `db:${p.id}`, profile: p, label: p.name, stored: true })),
  ...loaded,
].flatMap(e => [e, ...(undecidedPairs(e.profile.answers).length ? rolesOf(e.profile) : [])
  .map(role => ({ ...e, key: roleEntryKey(e.key, role), role, parent: e.key, name: e.label, label: `${e.label} · ${role.name}` }))]);

const answersOf = e => (e.role ? answersInRole(e.profile, e.role.id) : e.profile.answers);

function select(key) {
  const used = new Set(selected.values());
  const slot = [...Array(MAX).keys()].find(i => !used.has(i));
  if (slot === undefined) return false;
  selected.set(key, slot);
  return true;
}

// Built once, so that opened descriptions stay open when the selection changes.
const typeValues = TYPES.map(() => h('span', { class: 'type-values' }));
$('types').append(...TYPES.map((type, i) =>
  h('details', { class: 'type', id: `typ-${i + 1}` },
    h('summary', {}, h('span', { class: 'type-title' }, typeName(i + 1)), typeValues[i]),
    h('p', {}, h('strong', {}, 'Antrieb: '), `${type.motive}.`),
    ...type.portrait.map(p => h('p', {}, p)),
    h('p', {}, h('strong', {}, 'Fixierung: '), type.fixation),
    h('p', {}, h('strong', {}, 'Blockade: '), type.block),
    h('p', {}, h('strong', {}, 'Stärken: '), type.strengths),
    h('p', {}, h('strong', {}, 'Unter Druck: '), type.pressure),
    h('p', {}, h('strong', {}, 'Leicht zu verwechseln: '), type.contrast),
    h('p', {}, h('strong', {}, 'Frage zum Mitnehmen: '), type.question))));

function renderTypeValues(series) {
  typeValues.forEach((box, i) => box.replaceChildren(...series.map(s =>
    h('span', { class: 'type-value', title: s.label },
      legendKey(s.slot),
      h('span', { class: 'sr-only' }, `${s.label}: `),
      show(s.scores[i].total)))));
}

function pickRow({ key, profile, role, label }) {
  const p = role ? roleProgress(profile, role.id) : progress(profile.answers);
  const slot = selected.get(key);
  const state = role && p.open ? `${p.answered} von ${p.total}` : p.open ? `${p.percent} %` : 'vollständig';
  return h('label', { class: `pick${role ? ' pick-role' : ''}` },
    h('input', {
      type: 'checkbox', checked: slot !== undefined,
      onchange: e => {
        if (!e.target.checked) selected.delete(key);
        else if (!select(key)) toast(`Höchstens ${MAX} Kurven gleichzeitig.`);
        render();
      },
    }),
    slot === undefined ? h('span', { class: 'series-key', style: 'width:36px' }) : legendKey(slot),
    h('span', { class: 'pick-name' }, role ? h('span', { class: 'sr-only' }, `${label.slice(0, -role.name.length)}`) : null, role ? `Rolle: ${role.name}` : label),
    h('span', { class: 'muted small' }, state));
}

function render() {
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
      open: progress(e.profile.answers).open + (e.role ? roleProgress(e.profile, e.role.id).open : 0),
    }));
  // Only curves of one person: the name would repeat itself in every label.
  if (series.some(s => s.role) && new Set(series.map(s => s.parent ?? s.key)).size === 1) {
    for (const s of series) s.label = s.role ? s.role.name : 'Allgemein';
  }

  $('chart').replaceChildren(renderRadar(series.filter(s => s.progress.answered)));
  $('legend').replaceChildren(...series.map(s =>
    h('li', {}, legendKey(s.slot), h('span', {}, s.label, s.open ? ' (vorläufig)' : ''))));

  renderRoleChart(series.filter(s => s.role && roleProgress(s.profile, s.role.id).answered));

  const open = series.filter(s => s.open);
  $('incomplete').hidden = open.length === 0;
  $('incomplete').textContent = open.length
    ? `Noch nicht vollständig: ${open.map(s => `${s.label} (${s.open} offen)`).join(', ')}. Diese Werte sind vorläufig.`
    : '';

  $('verdicts').replaceChildren(...series.map(verdictCard));
  renderValues(series);
  renderTypeValues(series);
}

// Role curves often lie close to the general one. This chart enlarges the
// differences; each role is measured against its own profile.
function renderRoleChart(series) {
  $('role-chart-card').hidden = series.length === 0;
  if (!series.length) return;
  const curves = series.map(s => {
    const diff = new Map(roleShifts(s.profile, s.role.id).map(e => [e.type, e.diff]));
    return { ...s, scores: TYPES.map((_, i) => ({ type: i + 1, total: diff.get(i + 1) ?? 0 })) };
  });
  const largest = Math.max(...curves.flatMap(s => s.scores.map(e => Math.abs(e.total))));
  const range = Math.max(5, Math.ceil(largest / 5) * 5);
  $('role-chart').replaceChildren(renderRadar(curves, { range }));
  $('role-legend').replaceChildren(...curves.map(s => h('li', {}, legendKey(s.slot), h('span', {}, s.label))));
  $('role-chart-help').textContent = `Vergrößert dargestellt: Die mittlere Linie (0) ist das allgemeine Bild. Weiter außen ist ein Typ in dieser Rolle stärker, weiter innen schwächer. Der Rand steht für ${range} Punkte Unterschied.`;
}

const listTypes = types => types.map(typeName).join(types.length === 2 ? ' und ' : ', ').replace(/, ([^,]*)$/, ' und $1');

function verdictText({ level, leading }, role) {
  const where = role ? ['In der Rolle ', h('strong', {}, role.name), ' weisen deine Antworten'] : ['Deine Antworten weisen'];
  if (level === 'none') return 'Für eine Aussage fehlen noch Antworten zu einigen Typen.';
  if (level === 'clear') return [...where, ' klar auf ', h('strong', {}, `Typ ${typeName(leading[0])}`), '.'];
  if (level === 'close') return ['Nah beieinander liegen ', h('strong', {}, `Typ ${listTypes(leading)}`), '. Die Antworten entscheiden nicht zwischen ihnen.'];
  return 'Kein Typ tritt deutlich hervor. Lies die Beschreibungen und geh nach deinem eigenen Eindruck.';
}

function choiceText(profile, { leading }) {
  const choice = cleanChoice(profile.choice);
  if (choice === null) return null;
  if (choice === NONE) return 'Im Selbstabgleich hat keine der gezeigten Beschreibungen gepasst.';
  const agrees = leading.includes(choice);
  return ['Im Selbstabgleich gewählt: ', h('strong', {}, `Typ ${typeName(choice)}`),
    agrees ? '. Das passt zu den Antworten.' : '. Die Antworten legen etwas anderes nahe; lies am besten beide Beschreibungen.'];
}

// The motive behind the leading types; nothing where no type stands out.
function fixations({ level, leading }) {
  if (level !== 'clear' && level !== 'close') return null;
  return h('div', {},
    h('h3', {}, leading.length > 1 ? 'Fixierungen und Blockaden dahinter' : 'Fixierung und Blockade dahinter'),
    h('div', { class: 'fixations' }, ...leading.map(t => h('div', {},
      h('p', {}, h('strong', {}, `${typeName(t)}. Fixierung: `), TYPES[t - 1].fixation),
      h('p', {}, h('strong', {}, 'Blockade: '), TYPES[t - 1].block)))),
    h('p', { class: 'muted small', style: 'margin:0.6rem 0 0' }, 'Das ist eine Deutung, kein Befund. Prüf selbst, was davon du an dir kennst.'));
}

function shiftText(profile, role) {
  const shifts = roleShifts(profile, role.id);
  if (!shifts.length) return 'Kein Unterschied zu deinem allgemeinen Bild.';
  const list = (label, items) => items.length > 0 && `${label}: ${items.slice(0, 3).map(e => `${typeName(e.type)} (${signed(e.diff)})`).join(', ')}`;
  return `Gegenüber deinem allgemeinen Bild ${[list('stärker', shifts.filter(e => e.diff > 0)), list('schwächer', shifts.filter(e => e.diff < 0))].filter(Boolean).join('; ')}.`;
}

function roleCard(s) {
  const p = roleProgress(s.profile, s.role.id);
  const result = certainty(answersOf(s));
  const general = certainty(s.profile.answers);
  const same = result.level === general.level && result.leading.join() === general.leading.join();
  return h('article', { class: `card stack verdict-card role-card series-${s.slot + 1}`, 'data-level': result.level },
    h('h2', { style: 'margin:0;display:flex;align-items:center;gap:0.5rem' }, legendKey(s.slot), h('span', {}, s.label)),
    p.answered === 0
      ? h('p', { class: 'verdict' }, 'Für diese Rolle ist noch nichts beantwortet. Die Kurve gleicht deshalb dem allgemeinen Bild.')
      : [
        h('p', { class: 'verdict' }, ...[verdictText(result, s.role)].flat()),
        h('p', { class: 'role-shifts', style: 'margin:0' }, shiftText(s.profile, s.role)),
        same ? null : fixations(result),
      ],
    h('p', { class: 'muted small', style: 'margin:0' }, `Beruht auf ${p.answered} von ${PAIRS.length} Vergleichen, die du für diese Rolle neu beantwortet hast. Alles Übrige stammt aus den allgemeinen Antworten. Deshalb fallen die Unterschiede eher klein aus.`));
}

// Undecided pairs, but no roles yet: point to that step.
function roleInvitation(s) {
  const n = undecidedPairs(s.profile.answers).length;
  if (!s.stored || s.progress.open || !n || rolesOf(s.profile).length) return null;
  return h('p', { class: 'role-invitation', style: 'margin:0' },
    `${n === 1 ? 'Ein Vergleich ist' : `${n} Vergleiche sind`} unentschieden. `,
    h('a', { href: `test.html?p=${encodeURIComponent(s.profile.id)}&b=rollen` }, 'Für einzelne Rollen beantworten'));
}

function verdictCard(s) {
  if (s.role) return roleCard(s);
  const result = certainty(s.profile.answers);
  const hints = answerHints(s.profile.answers);
  const choice = choiceText(s.profile, result);
  const order = result.shares.map((share, i) => ({ type: i + 1, share })).filter(e => e.share >= 0.05).sort((a, b) => b.share - a.share);
  return h('article', { class: `card stack verdict-card series-${s.slot + 1}`, 'data-level': result.level },
    h('h2', { style: 'margin:0;display:flex;align-items:center;gap:0.5rem' }, legendKey(s.slot), h('span', {}, s.label)),
    h('p', { class: 'verdict' }, ...[verdictText(result)].flat()),
    choice && h('p', { class: 'verdict-choice', style: 'margin:0' }, ...[choice].flat()),
    fixations(result),
    roleInvitation(s),
    result.level !== 'none' && h('div', {},
      h('h3', {}, 'Liegt vorn in … % der Neuberechnungen'),
      h('ul', { class: 'shares' }, ...order.map(({ type, share }) => h('li', {},
        h('span', {}, typeName(type)),
        h('span', { class: 'share-bar', style: `width:${Math.round(share * 100)}%`, 'aria-hidden': 'true' }),
        h('b', {}, `${Math.round(share * 100)} %`))))),
    hints.length > 0 && h('div', {},
      h('h3', {}, 'Hinweise zu den Antworten'),
      h('ul', { class: 'hints' }, ...hints.map(k => h('li', {}, HINTS[k])))));
}

function renderValues(series) {
  $('values-card').hidden = series.length === 0;
  if (!series.length) return;

  const compare = series.length > 1;
  const spread = i => {
    const values = series.map(s => s.scores[i].total).filter(v => v !== null).map(Math.round);
    return values.length > 1 ? Math.max(...values) - Math.min(...values) : 0;
  };
  const largest = compare ? Math.max(...TYPE_NAMES.map((_, i) => spread(i))) : 0;

  $('values').replaceChildren(
    h('thead', {}, h('tr', {},
      h('th', { scope: 'col' }, 'Typ'),
      ...series.map(s => h('th', { scope: 'col' }, legendKey(s.slot), s.label)),
      compare && h('th', { scope: 'col' }, 'Abstand'))),
    h('tbody', {},
      ...TYPE_NAMES.map((_, i) => h('tr', {},
        h('th', { scope: 'row' }, typeName(i + 1)),
        ...series.map(({ scores }) => h('td', {}, show(scores[i].total), h('small', {}, `${show(scores[i].statements)} | ${show(scores[i].pairs)}`))),
        compare && h('td', { class: largest > 0 && spread(i) === largest ? 'is-large' : null }, String(spread(i)))))),
  );

  const box = $('differences');
  box.hidden = !compare;
  if (compare) {
    const top = TYPE_NAMES.map((_, i) => i + 1).filter(t => spread(t - 1) === largest);
    box.textContent = largest === 0
      ? 'Die ausgewählten Kurven haben überall dieselben Werte.'
      : `Größter Unterschied: ${largest} ${largest === 1 ? 'Punkt' : 'Punkte'} bei Typ ${listTypes(top)}.`;
  }
}

$('btn-compare').addEventListener('click', async () => {
  const files = await pickFiles({ accept: '.zip,.json,application/zip,application/json' });
  let skipped = 0;
  for (const file of files) {
    try {
      const profiles = await readProfiles(file);
      if (!profiles.length) toast(`${file.name} enthält kein Profil.`, { type: 'error' });
      for (const profile of profiles) {
        // Same file opened twice → one entry.
        const key = `file:${profile.id}:${profile.updatedAt}`;
        if (!loaded.some(e => e.key === key)) {
          loaded.push({ key, profile, label: `${profile.name} · Datei vom ${formatDateTime(profile.updatedAt) || 'unbekannt'}` });
        }
        if (!selected.has(key) && !select(key)) skipped++;
      }
    } catch (err) {
      console.error(err);
      toast(`${file.name}: ${err.message}`, { type: 'error', timeout: 8000 });
    }
  }
  if (skipped) toast(`Höchstens ${MAX} Kurven gleichzeitig – ${skipped} nicht angehakt.`, { timeout: 5000 });
  render();
});

async function load() {
  stored = sortByUpdate(await db.getAll('profiles'));
  render();
}

try {
  stored = sortByUpdate(await db.getAll('profiles'));
  const wanted = new URLSearchParams(location.search).get('p');
  // Without a wanted one start with the most recent complete profile, else the latest.
  const start = stored.find(p => p.id === wanted) ?? stored.find(p => progress(p.answers).open === 0) ?? stored[0];
  if (start) {
    const key = `db:${start.id}`;
    select(key);
    for (const e of entries()) if (e.parent === key && roleProgress(start, e.role.id).answered) select(e.key);
  }
  render();
  db.onChange(load);
} catch (err) {
  console.error(err);
  toast(`Daten konnten nicht geladen werden: ${err.message}`, { type: 'error', timeout: 8000 });
}
