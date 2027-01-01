#!/usr/bin/env node
// Runs in headless Chrome (fresh profile), against a temporary copy of the
// app so the update scenario can change files:
//   1. tests/index.html self-test
//   2. all pages and the icon generator load without console errors
//   3. All nine types: click through every page, expect that type as result
//   4. E2E: create a profile, answer, compare → server OFF → reload: app + data still there
//      → server ON with bumped version → new version waits (no silent
//      switch) → "Update" button → reload into the new version
// Served below /ennea-typen/, as GitHub Pages does.
//   npm run test:browser                  everything
//   node tools/test-browser.mjs selftest  parts 1 and 2 only
//   node tools/test-browser.mjs types     fill in all forms once per type only
//   node tools/test-browser.mjs flow      questionnaire and result page only
//   node tools/test-browser.mjs offline   offline and update only
//   The four parts are independent and can run at the same time.
//   (CHROME=/path/to/chrome to override)
import { spawn } from 'node:child_process';
import { mkdtemp, rm, cp, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const source = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv[2];
const site = await mkdtemp(path.join(tmpdir(), 'ennea-typen-copy-'));
const root = path.join(site, 'ennea-typen');
await cp(source, root, { recursive: true, filter: f => !/[\\/](\.git|node_modules)$/.test(f) });
const CANDIDATES = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean);
const chromePath = CANDIDATES.find(p => existsSync(p));
if (!chromePath) { console.error('Chrome nicht gefunden – Pfad per CHROME=… angeben.'); process.exit(2); }

const swSource = await readFile(path.join(root, 'sw.js'), 'utf8');
const APP_ID = /const APP_ID = '([^']+)'/.exec(swSource)[1];
const v1 = /const APP_VERSION = '([^']+)'/.exec(swSource)[1];
const v2 = v1.replace(/\d+$/, n => Number(n) + 1);

let server = await startServer({ root: site, port: 0, quiet: true });
const port = server.address().port;
const base = `http://127.0.0.1:${port}/ennea-typen/`;
// closeAllConnections: keep-alive sockets would otherwise keep "the
// network" reachable for Chrome after close().
const stopServer = () => new Promise(r => { server.close(r); server.closeAllConnections(); });
const profile = await mkdtemp(path.join(tmpdir(), 'offline-app-chrome-'));

const chrome = spawn(chromePath, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--lang=de-DE', '--accept-lang=de-DE', 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });

const wsUrl = await new Promise((resolve, reject) => {
  let buf = '';
  chrome.stderr.on('data', d => {
    buf += d;
    const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf);
    if (m) resolve(m[1]);
  });
  chrome.on('exit', code => reject(new Error(`Chrome beendet (${code})`)));
  setTimeout(() => reject(new Error('Chrome startet nicht')), 15000);
});

// Minimal Chrome DevTools Protocol client (Node 22+ has a global WebSocket).
const ws = new WebSocket(wsUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let nextId = 0;
const pending = new Map();
const eventHandlers = [];
ws.addEventListener('message', e => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  else eventHandlers.forEach(fn => fn(msg));
});
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const id = ++nextId;
  pending.set(id, msg => (msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result)));
  ws.send(JSON.stringify({ id, method, params, sessionId }));
});

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Runtime.enable', {}, sessionId);
await send('Page.enable', {}, sessionId);

const problems = [];
eventHandlers.push(msg => {
  if (msg.sessionId !== sessionId) return;
  if (msg.method === 'Runtime.exceptionThrown') problems.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') problems.push(msg.params.args.map(a => a.value ?? a.description).join(' '));
});

const evaluate = async expression => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId)).result.value;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function open(url) {
  await send('Page.navigate', { url }, sessionId);
  for (let i = 0; i < 50 && (await evaluate('document.readyState').catch(() => '')) !== 'complete'; i++) await sleep(100);
}

let exitCode = 0;
try {
  if (!only || only === 'selftest') {
  // 1. App pages load without errors (and install the service worker).
  for (const page of ['index.html', 'test.html', 'auswertung.html', 'info.html', 'settings.html', 'tools/icon-generator.html']) {
    problems.length = 0;
    await open(base + page);
    await sleep(400);
    if (problems.length) { exitCode = 1; console.log(`✗ ${page}: ${problems.join(' | ')}`); }
    else console.log(`✓ ${page} lädt ohne Fehler`);
  }

  // 2. Self-test page.
  await open(base + 'tests/');
  let status = '';
  for (let i = 0; i < 300 && !status; i++) {
    status = await evaluate(`document.getElementById('summary')?.dataset.status || ''`);
    if (!status) await sleep(100);
  }
  const rows = await evaluate(`[...document.querySelectorAll('.result')].map(r => r.innerText.replace(/\\s+/g, ' ').trim())`);
  rows.forEach(r => console.log(r.replace('✅', '✓').replace('❌', '✗')));
  if (status !== 'pass') exitCode = 1;
  console.log(status === 'pass' ? 'Selbsttest: alle bestanden.\n' : `Selbsttest fehlgeschlagen (${status || 'Timeout'}).\n`);

  }

  if (only !== 'selftest') {
  // Helpers for parts 3 and 4.
  const step = (ok, label) => { console.log(`${ok ? '✓' : '✗'} E2E: ${label}`); if (!ok) exitCode = 1; return ok; };
  const waitFor = async (expression, ms = 10000) => {
    for (let t = 0; t < ms; t += 100) {
      const v = await evaluate(expression).catch(() => null);
      if (v) return v;
      await sleep(100);
    }
    return null;
  };
  const menuVersion = `document.querySelector('.menu-version')?.textContent || ''`;
  const titleVersion = `document.querySelector('.app-header .app-version')?.textContent || ''`;

  await open(base + 'index.html');
  step(await waitFor('!!navigator.serviceWorker.controller'), 'Service Worker steuert die Seite');
  step(await waitFor(`${titleVersion} === 'v${v1}'`), `Header zeigt v${v1}`);

  // 3. All nine types. Questions and answers are found by the text on the
  // screen, not by id or value: a mix-up between display and storage shows.
  if (!only || only === 'types') {
  problems.length = 0;
  const forward = () => evaluate(`document.getElementById('btn-forward').click()`);
  for (let type = 1; type <= 9; type++) {
    await open(base + 'index.html');
    await waitFor(`!!document.getElementById('new-form')`);
    await evaluate(`(() => {
      const f = document.getElementById('new-form');
      f.elements.name.value = 'Typ-Test ${type}';
      f.requestSubmit();
    })()`);
    for (let page = 1; page <= 10; page++) {
      // Page 1 opens without a page key in the URL.
      await waitFor(`document.querySelectorAll('.question.is-open').length === 9 && (${page} === 1 || location.search.includes('b=${page}'))`);
      await evaluate(`(async () => {
        const { answersFor } = await import('./tests/suite.js');
        const { STATEMENTS, PAIRS } = await import('./lib/items.js');
        const answers = answersFor(${type});
        const text = (el, selector) => el.querySelector(selector)?.textContent;
        for (const el of document.querySelectorAll('.question')) {
          const pair = !!el.querySelector('.pair-texts');
          const q = pair
            ? PAIRS.find(e => e.left.text === text(el, '[data-side="left"]') && e.right.text === text(el, '[data-side="right"]'))
            : STATEMENTS.find(e => e.text === text(el, 'legend span:last-child'));
          const label = (pair ? ['klar links', 'eher links', 'kommt darauf an', 'eher rechts', 'klar rechts'] : ['––', '–', '○', '+', '++'])[answers[q.id]];
          [...el.querySelectorAll('.scale label')].find(e => e.textContent === label).click();
        }
      })()`);
      await forward();
    }
    const saved = `(async () => {
      const { db } = await import('./lib/db.js');
      return (await db.getAll('profiles')).find(p => p.name === 'Typ-Test ${type}');
    })()`;
    step(await waitFor(`(async () => {
      const { answersFor } = await import('./tests/suite.js');
      const expected = Object.entries(answersFor(${type}));
      const { answers } = await ${saved};
      return expected.length === 90 && Object.keys(answers).length === 90 && expected.every(([id, v]) => answers[id] === v);
    })()`), `Typ ${type}: alle 90 Antworten angeklickt und richtig gespeichert`);

    await waitFor(`document.querySelectorAll('input[name="choice"]').length >= 4`);
    await evaluate(`(async () => {
      const { TYPES } = await import('./lib/types.js');
      [...document.querySelectorAll('.choice')].find(e => e.textContent.includes(TYPES[${type - 1}].portrait[0])).click();
    })()`);
    step(await waitFor(`${saved}.then(p => p.choice === ${type})`), `Typ ${type}: eigene Beschreibung steht zur Wahl, Auswahl gespeichert`);
    await forward();
    const result = await waitFor(`location.pathname.endsWith('/auswertung.html') && document.querySelector('.verdict-card .verdict')?.textContent`);
    step(await evaluate(`(() => {
      const cards = document.querySelectorAll('.verdict-card');
      return cards.length === 1 && cards[0].dataset.level === 'clear'
        && cards[0].querySelector('.verdict strong').textContent.startsWith('Typ ${type}')
        && cards[0].querySelector('.verdict-choice').textContent.includes('passt zu den Antworten')
        && cards[0].querySelector('.pattern').dataset.type === '${type}';
    })()`).catch(() => false), `Typ ${type}: Auswertung ergibt klar Typ ${type}${result ? ` („${result}“)` : ' (keine Auswertung)'}`);
    // The following parts expect an empty database.
    await evaluate(`(async () => {
      const { db } = await import('./lib/db.js');
      for (const p of await db.getAll('profiles')) await db.delete('profiles', p.id);
    })()`);
  }
  step(problems.length === 0, `Alle Typen: keine Konsolenfehler${problems.length ? `: ${problems.join(' | ')}` : ''}`);
  await open(base + 'index.html');
  await waitFor(`!!document.getElementById('new-form')`);
  }

  // 4. E2E: questionnaire in detail, offline + update flow.
  if (only !== 'types') {
  await evaluate(`(() => {
    const f = document.getElementById('new-form');
    f.elements.name.value = 'Offline-Test';
    f.requestSubmit();
  })()`);
  step(await waitFor(`document.querySelectorAll('.question').length === 9`), 'Profil angelegt, Seite 1 mit neun Aussagen');
  const profileUrl = await evaluate(`'?p=' + new URLSearchParams(location.search).get('p')`);
  if (only !== 'offline') {
  const stored = () => evaluate(`import('./lib/db.js').then(m => m.db.getAll('profiles')).then(r => JSON.stringify(r[0]))`);
  const first = await evaluate(`document.querySelector('.question').id`);
  await evaluate(`document.querySelectorAll('.question').forEach((q, i) => q.querySelectorAll('input')[i % 5].click())`);
  await evaluate(`document.querySelector('#${first} input[value="4"]').click()`); // correction
  step(await waitFor(`document.getElementById('progress-counts').textContent.startsWith('9 von 90')`), 'Fortschrittsleiste: 9 von 90');
  step((await evaluate(`document.getElementById('progress-percent').textContent`)) === '10 % fertig', 'Prozentangabe: 10 %');
  await sleep(300);
  const { answers } = JSON.parse(await stored());
  step(Object.keys(answers).length === 9 && answers[first] === 4, 'Antworten samt Korrektur gespeichert');
  await evaluate(`document.getElementById('btn-forward').click()`);
  step(await waitFor(`location.search.includes('b=2') && document.querySelectorAll('.question.is-open').length === 9`), 'Weiter zu Seite 2');
  const second = await evaluate(`document.querySelector('.question').id`);
  await evaluate(`history.back()`);
  step(await waitFor(`document.querySelector('#${first} input[value="4"]')?.checked`), 'Zurück: Antworten sind noch da');
  await evaluate(`document.getElementById('btn-next-open').click()`);
  step(await waitFor(`document.activeElement?.id === '${second}'`), '"Nächste offene Frage" springt auf Seite 2');
  await evaluate(`document.querySelectorAll('.sheet-tab')[2].click()`);
  step(await waitFor(`document.getElementById('self-check-locked')?.textContent.includes('81 Fragen')`), 'Selbstabgleich ist gesperrt, solange Fragen offen sind');
  await evaluate(`document.querySelectorAll('.sheet-tab')[1].click()`);
  step(await waitFor(`document.querySelectorAll('.pair-texts').length === 9`), 'Vergleiche: neun Satzpaare je Seite');
  await evaluate(`document.querySelector('.question input[value="3"]').click()`);
  step(await waitFor(`document.querySelector('.question [data-side="right"]').classList.contains('is-preferred')`), 'Bevorzugter Satz ist markiert');
  await evaluate(`document.querySelector('.question input[value="2"]').click()`);
  step(await waitFor(`!document.querySelector('.question .is-preferred') && !document.querySelector('.question').classList.contains('is-open')`), 'Kommt darauf an: beantwortet, kein Satz markiert');

  // Complete the test for type 5, choose in the self-check, add a second profile.
  await evaluate(`(async () => {
    const { db } = await import('./lib/db.js');
    const { answersFor } = await import('./tests/suite.js');
    const [p] = await db.getAll('profiles');
    await db.put('profiles', { ...p, answers: answersFor(5) });
  })()`);
  await open(base + 'test.html' + profileUrl);
  step(await waitFor(`document.querySelectorAll('input[name="choice"]').length === 4`), 'Selbstabgleich: drei Beschreibungen und „keine davon“');
  step(await evaluate(`!/Typ|Punkt|\\d/.test(document.querySelector('[role=radiogroup]').textContent)`), 'Beschreibungen ohne Nummer und Punktzahl');
  await evaluate(`document.querySelector('input[name="choice"][value="5"]').click()`);
  await sleep(300);
  step(JSON.parse(await stored()).choice === 5, 'Auswahl gespeichert');
  await open(base + 'auswertung.html' + profileUrl);
  step(await waitFor(`document.querySelector('.verdict-card')?.dataset.level === 'clear' && document.querySelector('.verdict').textContent.includes('Typ 5')`), 'Ergebnis: klar Typ 5');
  step(await evaluate(`document.querySelector('.verdict-choice').textContent.includes('passt zu den Antworten')`), 'Selbstabgleich steht neben dem Ergebnis');
  step(await evaluate(`document.querySelectorAll('.pattern').length === 1 && document.querySelector('.pattern[data-type="5"]').querySelectorAll('.signs li').length === 3 && !!document.querySelector('.pattern .step') && !document.querySelector('.self-check-link')`), 'Gewählter Typ mit Anzeichen, Richtung und Versuch');
  step(await evaluate(`document.querySelectorAll('.patterns > .pause').length === 1 && /Körper.*fühle.*sofort tun/.test(document.querySelector('.patterns > .pause').textContent)`), 'Einmal für alle Typen: Empfindung, Gefühl und Impuls unterscheiden');
  const choose = value => evaluate(`import('./lib/db.js').then(async m => { const [p] = await m.db.getAll('profiles'); await m.db.put('profiles', { ...p, choice: ${value} }); })`);

  // Own plan: adopt, edit, look back from the next day on.
  const press1 = text => evaluate(`[...document.querySelectorAll('.verdict-card button')].find(b => b.textContent === '${text}').click()`);
  const type = (selector, text) => evaluate(`(() => { const e = document.querySelector('${selector}'); e.focus(); e.value = ${JSON.stringify(text)}; e.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  const plans = async () => Object.values(JSON.parse(await stored()).plans ?? {});
  await press1('Als Vorsatz übernehmen');
  step(await evaluate(`document.activeElement.localName === 'textarea' && document.activeElement.value.startsWith('Wenn ich vor dem Reden')`), 'Versuch als Vorsatz: Textfeld vorbelegt und im Fokus');
  await type('.plan-form textarea', 'Wenn ich zögere, dann sage ich etwas.');
  await press1('Speichern');
  step(await waitFor(`document.querySelector('.step.plan .plan-text')?.textContent === 'Wenn ich zögere, dann sage ich etwas.' && !document.querySelector('.pattern .step') && !document.querySelector('.plan-form')`), 'Vorsatz steht oben, kein zweiter Vorschlag, am selben Tag keine Frage');
  step((await plans()).length === 1 && (await plans())[0].type === 5 && !('tried' in (await plans())[0]), 'Vorsatz gespeichert');
  const yesterday = () => evaluate(`import('./lib/db.js').then(async m => { const [p] = await m.db.getAll('profiles'); const back = d => d && new Date(Date.parse(d) - 864e5).toISOString(); await m.db.put('profiles', { ...p, plans: Object.fromEntries(Object.entries(p.plans).map(([k, v]) => [k, { ...v, createdAt: back(v.createdAt), reviewedAt: back(v.reviewedAt) }])) }); })`);
  await yesterday();
  await open(base + 'auswertung.html' + profileUrl);
  step(await waitFor(`document.querySelector('.plan-form')?.textContent.includes('Hast du es ausprobiert?')`), 'Am nächsten Tag fragt die Seite nach');
  await type('.plan-form textarea', 'keine Gelegenheit');
  await press1('noch nicht');
  step(await waitFor(`document.querySelector('.plan-form textarea').value === 'keine Gelegenheit' && document.querySelector('.plan-form [aria-pressed="true"]')?.textContent === 'noch nicht'`), 'Notiz bleibt beim Antippen stehen');
  await press1('Rückblick speichern');
  step(await waitFor(`!document.querySelector('.plan-form') && document.querySelector('.step.plan').textContent.includes('noch nicht ausprobiert')`), '„Noch nicht“: Vorsatz bleibt offen, heute keine weitere Frage');
  await yesterday();
  await open(base + 'auswertung.html' + profileUrl);
  await waitFor(`!!document.querySelector('.plan-form')`);
  await type('.plan-form textarea', 'ging gut');
  await press1('ja');
  await press1('Rückblick speichern');
  step(await waitFor(`!document.querySelector('.step.plan') && !!document.querySelector('.pattern .step button') && document.querySelector('.plan-history')?.textContent.includes('ging gut')`), 'Ausprobiert: Rückblick in der Liste, neuer Vorsatz möglich');
  step((await plans())[0].tried === 'yes' && (await plans())[0].note === 'ging gut', 'Rückblick gespeichert');

  // "Save snapshot" asks whether plans go into the file.
  await open(base + 'index.html');
  await waitFor(`!!document.querySelector('#profile-list li')`);
  await evaluate(`window.showSaveFilePicker = undefined; window.__files = []; URL.createObjectURL = b => { __files.push(b); return 'blob:x'; }; HTMLAnchorElement.prototype.click = () => {}; navigator.canShare = () => false;`);
  for (const keep of [true, false]) {
    await evaluate(`[...document.querySelectorAll('#profile-list button')].find(b => b.textContent.includes('Stand speichern')).click()`);
    await waitFor(`!!document.querySelector('dialog[open] input[type=checkbox]')`);
    if (!keep) await evaluate(`document.querySelector('dialog input[type=checkbox]').click()`);
    await evaluate(`document.querySelector('dialog .btn-primary').click()`);
    const n = keep ? 1 : 2;
    step(await waitFor(`window.__files.length === ${n}`) && await evaluate(`__files[${n - 1}].text().then(s => ('plans' in JSON.parse(s).stores.profiles[0]) === ${keep})`), `Stand speichern mit ${keep ? 'allen' : 'weggelassenen'} Vorsätzen`);
  }
  await choose(9);
  await open(base + 'auswertung.html' + profileUrl);
  step(await waitFor(`document.querySelector('div.pattern')?.dataset.type === '9' && !!document.querySelector('div.pattern .step')`), 'Andere Wahl als der Test: der gewählte Typ wird erklärt');
  step(await evaluate(`(() => { const d = document.querySelector('details.pattern[data-type="5"]'); return d && !d.open && !d.querySelector('.step'); })()`), 'Typ nach den Antworten steht zugeklappt und ohne Versuch darunter');
  await choose(5);
  await evaluate(`(async () => {
    const { createProfile } = await import('./lib/profiles.js');
    const { QUESTIONS } = await import('./lib/items.js');
    await createProfile('Vergleich', { answers: Object.fromEntries(QUESTIONS.map(q => [q.id, 2])) });
  })()`);
  await waitFor(`document.querySelectorAll('#pick-list input').length === 2`);
  await evaluate(`document.querySelector('#pick-list input:not(:checked)').click()`);
  step(await waitFor(`document.querySelectorAll('#chart .radar-area').length === 2`), 'Radar: zwei Profile übereinander');
  step(await evaluate(`[...document.querySelectorAll('.verdict-card')].some(c => c.dataset.level === 'open' && c.querySelector('.hints'))`), 'Einheitliche Antworten: kein Typ, dafür ein Hinweis');
  step(await waitFor(`document.querySelectorAll('#values tbody tr').length === 9 && document.querySelector('#differences').textContent.includes('Größter Unterschied')`), 'Wertetabelle mit Unterschieden');
  await evaluate(`document.querySelector('#typ-3 > summary').click(); document.querySelector('#pick-list input').click()`);
  step(await waitFor(`document.getElementById('typ-3').open && document.querySelectorAll('#typ-3 .type-value').length === 1`), 'Beschreibung bleibt offen, wenn sich die Auswahl ändert');
  step(await evaluate(`document.querySelectorAll('#types .path').length === 9 && !document.querySelector('#types .path[open]') && !document.querySelector('.patterns .path')
    && [...document.querySelectorAll('#weg-9 li a')].map(a => a.getAttribute('href')).join() === 'https://mkaul.github.io/near-misses/map-nonduality.html?lang=de#einverstanden,https://mkaul.github.io/near-misses/map-christ.html?lang=de#ruhen'`), 'Spiritueller Weg: je Typ zugeklappt mit Links, nicht beim Ergebnis');
  await evaluate(`document.querySelector('#pick-list input').click()`);
  await evaluate(`document.querySelector('.radar-hit').focus()`);
  step(await waitFor(`!document.querySelector('.radar-tooltip').hidden`), 'Tooltip am Typ');

  // "It depends": the follow-up opens in the same card.
  await evaluate(`(async () => {
    const { db } = await import('./lib/db.js');
    const { answersFor } = await import('./tests/suite.js');
    const p = (await db.getAll('profiles')).find(e => e.name === 'Offline-Test');
    await db.put('profiles', { ...p, answers: answersFor(5), choice: null });
  })()`);
  const own = () => evaluate(`import('./lib/db.js').then(m => m.db.getAll('profiles')).then(r => JSON.stringify(r.find(e => e.name === 'Offline-Test')))`).then(JSON.parse);
  const card = n => `document.querySelectorAll('.question')[${n}]`;
  const press = (n, key) => evaluate(`${card(n)}.querySelector('.follow-up [data-key="${key}"]').click()`);
  await open(base + 'test.html' + profileUrl + '&b=8');
  await waitFor(`document.querySelectorAll('.question').length === 9`);
  step(await evaluate(`[...document.querySelectorAll('.follow-up')].every(e => e.hidden)`), 'Ohne „kommt darauf an“ keine Nachfrage');
  await evaluate(`${card(0)}.querySelector('input[value="2"]').click()`);
  step(await waitFor(`${card(0)}.querySelectorAll('.follow-up button').length === 7`), '„Kommt darauf an“ öffnet die Nachfrage in derselben Karte');
  await press(0, 'kraft');
  await press(0, 'then-0');
  step(await waitFor(`${card(0)}.querySelector('.follow-up-rule')?.textContent.startsWith('Wenn ich die Kraft dafür habe: ' + ${card(0)}.querySelector('[data-side="left"]').textContent)`), 'Zwei Antippen, dann steht die Regel da');
  await press(0, 'edit');
  await press(0, 'fair');
  await press(0, 'then-4');
  await evaluate(`${card(1)}.querySelector('input[value="2"]').click()`);
  await press(1, 'anderes');
  await evaluate(`(() => { const e = ${card(1)}.querySelector('.follow-up input'); e.focus(); e.value = 'ich ausgeschlafen bin'; })()`);
  await press(1, 'then-0');
  await evaluate(`${card(2)}.querySelector('input[value="2"]').click()`);
  await press(2, 'rolle');
  await press(2, 'idea-Beruf');
  await waitFor(`${card(2)}.querySelectorAll('.role-row').length === 1`);
  await evaluate(`(() => { const f = ${card(2)}.querySelector('form'); f.querySelector('input').value = 'Chor'; f.requestSubmit(); })()`);
  step(await waitFor(`${card(2)}.querySelectorAll('.role-row').length === 2`), 'Rollen gleich in der Nachfrage angelegt');
  await evaluate(`${card(2)}.querySelectorAll('.role-row')[0].querySelectorAll('button')[0].click()`);
  await evaluate(`${card(2)}.querySelectorAll('.role-row')[1].querySelectorAll('button')[1].click()`);
  await press(2, 'done');
  await evaluate(`${card(3)}.querySelector('input[value="2"]').click()`);
  await press(3, 'rolle');
  step(await waitFor(`${card(3)}.querySelectorAll('.role-row').length === 2`), 'Bekannte Rollen stehen beim nächsten Vergleich bereit');
  await evaluate(`${card(4)}.querySelector('input[value="2"]').click()`);
  await press(4, 'keine');
  await sleep(500);
  const saved = await own();
  step(JSON.stringify(Object.values(saved.conditions)) === JSON.stringify([{ reason: 'fair', then: 4 }, { reason: 'anderes', text: 'ich ausgeschlafen bin', then: 0 }, { reason: 'rolle' }, { reason: 'rolle' }, { reason: 'keine' }]), 'Bedingungen gespeichert, Änderung übernommen');
  step(await evaluate(`document.getElementById('progress-counts').textContent.includes('1 Nachfrage offen')`), 'Offene Nachfrage steht in der Fortschrittsleiste');
  await open(base + 'test.html' + profileUrl + '&b=1');
  await waitFor(`document.querySelectorAll('.question').length === 9`);
  await evaluate(`document.getElementById('btn-next-open').click()`);
  step(await waitFor(`document.activeElement === ${card(3)} && location.search.includes('b=8')`), '"Nächste offene Frage" führt zur offenen Nachfrage');
  await evaluate(`document.querySelectorAll('.sheet-tab')[2].click()`);
  step(await waitFor(`document.querySelectorAll('input[name="choice"]').length >= 4`), 'Offene Nachfragen sperren den Selbstabgleich nicht');
  await open(base + 'auswertung.html' + profileUrl);
  step(await waitFor(`document.getElementById('legend').textContent === 'AllgemeinBedingung erfülltBedingung nicht erfülltBeruf' + 'Chor' && document.querySelectorAll('#chart .radar-area').length === 5`), 'Radar: allgemein, erfüllt, nicht erfüllt und zwei Rollen');
  step(await evaluate(`new Set([...document.querySelectorAll('#legend .radar-line')].map(e => getComputedStyle(e).stroke)).size === 5`), 'Alle Kurven haben verschiedene Farben');
  step(await evaluate(`!document.getElementById('view-chart-card').hidden && document.querySelectorAll('#view-chart .radar-area').length === 4`), 'Zweites Radar zeigt die Unterschiede vergrößert');
  step(await evaluate(`document.querySelectorAll('.view-card').length === 4 && [...document.querySelectorAll('.view-card .verdict')].every(e => e.textContent.includes('zu wenige'))`), 'Kein führender Typ aus ein oder zwei Vergleichen');
  step(await evaluate(`document.querySelectorAll('.rules li').length === 3 && document.querySelector('.rules').textContent.includes('Wenn ich ausgeschlafen bin: ')`), 'Wenn-dann-Regeln im Wortlaut');
  step(await evaluate(`document.querySelector('.reason-pattern').textContent.includes('zu wenig') && document.querySelector('.follow-up-link a').href.endsWith('b=8')`), 'Kein Muster aus einer einzigen Antwort, Link zur offenen Nachfrage');
  step(await evaluate(`document.querySelector('.verdict-card .pattern').textContent.includes('Blockade') && !document.querySelector('.pattern .step') && document.querySelector('.self-check-link a').href.endsWith('b=selbst')`), 'Ohne Wahl: Fixierung und Blockade, kein Versuch, Link zum Selbstabgleich');
  const tone = t => `[...document.querySelectorAll('.tone-options button')].find(b => b.dataset.key.endsWith('-${t}'))`;
  const metCount = `[...document.querySelectorAll('.pick')].find(e => e.textContent.includes('Bedingung erfüllt'))?.textContent`;
  step(await evaluate(`document.querySelectorAll('.tone-row').length === 1 && ${metCount}.includes('1 Vergleich')`), 'Eigene Bedingung wird zum Einordnen angeboten und zählt noch nicht');
  await evaluate(`${tone('bad')}.focus(); ${tone('bad')}.click()`);
  step(await waitFor(`${tone('bad')}.getAttribute('aria-pressed') === 'true' && ${metCount}.includes('2 Vergleiche') && document.activeElement === ${tone('bad')}`), 'Als ungünstig eingeordnet: zählt für die Kurven, Fokus bleibt');
  await sleep(300);
  step((await own()).conditions.x14.tone === 'bad', 'Einordnung gespeichert');

  // DE/EN switch: at once, without reload, and remembered.
  const toggle = `document.querySelector('.lang-toggle').click()`;
  const visible = lang => `[...document.querySelectorAll('body [lang="${lang}"]')].filter(e => e.offsetParent).length`;
  await evaluate(`window.__noReload = true; document.querySelector('#typ-3 > summary').click()`);
  await evaluate(toggle);
  step(await waitFor(`document.documentElement.lang === 'en' && document.title === 'Results – Ennea Types' && document.querySelector('h1').innerText === 'Results'`), 'Auf Englisch umgeschaltet: Titel und Überschrift');
  step(await evaluate(`window.__noReload && ${visible('de')} === 0 && document.getElementById('legend').textContent.startsWith('GeneralCondition met') && document.querySelector('#typ-3').open && document.querySelector('#typ-3 summary').textContent.includes('3 · Achieving')`), 'Ohne Neuladen: Kurven und Typen englisch, Beschreibung bleibt offen');
  step(await evaluate(`document.querySelector('.rules').textContent.includes('If ich ausgeschlafen bin: ') && ${tone('bad')}.getAttribute('aria-pressed') === 'true'`), 'Eigene Worte bleiben, wie sie sind, die Einordnung auch');
  await open(base + 'test.html' + profileUrl + '&b=8');
  step(await waitFor(`document.documentElement.lang === 'en' && document.querySelector('.follow-up-rule')?.textContent.startsWith('If it is right') || document.querySelector('.follow-up-rule')?.textContent.startsWith('If ')`), 'Sprache bleibt gemerkt, Regel auf Englisch');
  const checked = `[...document.querySelectorAll('.question input:checked')].map(e => e.name + e.value).join()`;
  const before = await evaluate(checked);
  await evaluate(toggle);
  step(await waitFor(`document.documentElement.lang === 'de' && document.getElementById('sheet-title').textContent.startsWith('Schritt 2') && document.querySelector('.follow-up-rule')?.textContent.startsWith('Wenn ')`), 'Zurück auf Deutsch mitten im Fragebogen');
  step((await evaluate(checked)) === before && before.length > 0, 'Antworten bleiben beim Umschalten angekreuzt');
  for (const page of ['index.html', 'info.html', 'settings.html']) {
    await open(base + page);
    const german = await evaluate(`document.body.innerText.length`);
    await evaluate(toggle);
    step(await waitFor(`document.documentElement.lang === 'en' && ${visible('de')} === 0 && ${visible('en')} > 0 && !/[äöüß]/i.test(document.querySelector('main').innerText.replace(/Óscar|Ichazo|Offline-Test|Vergleich/g, ''))`), `${page}: ganz auf Englisch`);
    await evaluate(toggle);
    step(await waitFor(`document.documentElement.lang === 'de' && ${visible('en')} === 0 && Math.abs(document.body.innerText.length - ${german}) < 40`), `${page}: wieder auf Deutsch`);
  }
  step(problems.length === 0, `Keine Konsolenfehler${problems.length ? `: ${problems.join(' | ')}` : ''}`);

  // A statement on the middle offers the follow-up, but only on request.
  await open(base + 'test.html' + profileUrl + '&b=1');
  await waitFor(`document.querySelectorAll('.question').length === 9`);
  const box = `document.querySelector('.question .follow-up')`;
  const openBefore = await evaluate(`document.getElementById('progress-counts').textContent`);
  await evaluate(`document.querySelector('.question input[value="2"]').click()`);
  step(await waitFor(`${box}.classList.contains('is-ask') && ${box}.querySelectorAll('button').length === 1`), 'Aussage auf der Mitte: nur das Angebot, nichts klappt auf');
  step((await evaluate(`document.getElementById('progress-counts').textContent`)) === openBefore, 'Kein neuer offener Punkt');
  await evaluate(`${box}.querySelector('[data-key="ask"]').click()`);
  step(await waitFor(`[...${box}.querySelectorAll('button')].map(b => b.dataset.key).join() === 'rolle,anderes,done'`), 'Nachfrage bietet Rolle und eigene Worte');
  await evaluate(`${box}.querySelector('[data-key="anderes"]').click()`);
  await evaluate(`(() => { const e = ${box}.querySelector('input'); e.focus(); e.value = 'ich Zeit habe'; })()`);
  await evaluate(`${box}.querySelector('[data-key="then-4"]').click()`);
  step(await waitFor(`${box}.querySelector('.follow-up-rule')?.textContent.startsWith('Wenn ich Zeit habe: trifft eher zu')`), 'Regel zur Aussage');
  await sleep(400);
  await open(base + 'auswertung.html' + profileUrl);
  step(await waitFor(`document.querySelector('.statement-count')?.textContent.startsWith('Bei einer Aussage') && document.querySelectorAll('.rules li').length === 4`), 'Auswertung führt die Aussage bei den Regeln');

  // Narrow phone: nothing may stick out sideways.
  await send('Emulation.setDeviceMetricsOverride', { width: 320, height: 700, deviceScaleFactor: 1, mobile: true }, sessionId);
  for (const page of ['index.html', `test.html${profileUrl}&b=1`, `test.html${profileUrl}&b=8`, `test.html${profileUrl}&b=selbst`, `auswertung.html${profileUrl}`, 'info.html', 'settings.html']) {
    await open(base + page);
    await waitFor(`!document.getElementById('test')?.hidden`);
    const width = await evaluate('document.documentElement.scrollWidth');
    step(width === 320, `320 px breit ohne Überlauf: ${page.replace(profileUrl, '')}${width === 320 ? '' : ` (${width})`}`);
    if (page.endsWith('b=8')) step(await evaluate(`document.querySelectorAll('.scale-pair span').length === 45 && [...document.querySelectorAll('.scale-pair span')].every(e => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight)`), '320 px breit: Knöpfe der Vergleiche fassen ihren Text');
  }
  await open(base + 'test.html' + profileUrl + '&b=1');
  await waitFor(`document.querySelectorAll('.question').length === 9`);
  await evaluate(`document.querySelectorAll('.question')[1].querySelector('input[value="2"]').click()`);
  await evaluate(`document.querySelectorAll('.question')[1].querySelector('[data-key="ask"]').click()`);
  await evaluate(`document.querySelectorAll('.question')[1].querySelector('[data-key="rolle"]').click()`);
  step(await waitFor(`document.querySelectorAll('.question')[1].querySelectorAll('.role-row').length === 2 && document.documentElement.scrollWidth === 320`), '320 px breit ohne Überlauf: Rollen bei einer Aussage');
  await evaluate(`localStorage.setItem('ennea-typen:lang', '"en"')`);
  for (const page of ['index.html', `test.html${profileUrl}&b=1`, `test.html${profileUrl}&b=8`, `test.html${profileUrl}&b=selbst`, `auswertung.html${profileUrl}`, 'info.html', 'settings.html']) {
    await open(base + page);
    await waitFor(`!document.getElementById('test')?.hidden`);
    const width = await evaluate('document.documentElement.scrollWidth');
    step(width === 320, `320 px breit ohne Überlauf, englisch: ${page.replace(profileUrl, '')}${width === 320 ? '' : ` (${width})`}`);
    step(await evaluate(`(e => e.scrollWidth <= e.clientWidth)(document.querySelector('.app-title > span'))`), `320 px breit: App-Name nicht abgeschnitten (${page.replace(profileUrl, '')})`);
    if (page.endsWith('b=8')) step(await evaluate(`[...document.querySelectorAll('.scale-pair span')].every(e => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight)`), '320 px breit, englisch: Knöpfe der Vergleiche fassen ihren Text');
  }
  await evaluate(`localStorage.removeItem('ennea-typen:lang')`);
  await send('Emulation.clearDeviceMetricsOverride', {}, sessionId);

  // "Stand speichern" format → open for comparison, without writing to the DB.
  const fromFile = await evaluate(`(async () => {
    const { db } = await import('./lib/db.js');
    const { readProfiles } = await import('./lib/profiles.js');
    const { collectBackup, backupToJson } = await import('./lib/backup.js');
    const [p] = await db.getAll('profiles');
    const json = await backupToJson(await collectBackup({ getAll: async () => [p] }));
    const read = await readProfiles(new File([json], 'stand.json'));
    return read.length === 1 && read[0].name === p.name && read[0].choice === (p.choice ?? null) && Object.keys(read[0].answers).length === 90;
  })()`);
  step(fromFile, 'Gespeicherter Stand lässt sich zum Vergleich lesen');

  }

  if (only !== 'flow') {
  await stopServer();
  problems.length = 0;
  await open(base + 'index.html');
  step(await waitFor(`[...document.querySelectorAll('.profile-name')].some(e => e.textContent === 'Offline-Test')`), 'Server aus: App startet aus dem Cache, Profil aus IndexedDB da');
  await open(base + 'test.html' + profileUrl);
  step(await waitFor(`document.querySelectorAll('.question').length === 9`), 'Server aus: Fragebogen lädt');
  await open(base + 'info.html');
  step(await waitFor(`document.querySelectorAll('#sources tbody tr').length === 54`), 'Server aus: Info-Seite lädt');
  await open(base + 'auswertung.html');
  step(await waitFor(`!!document.querySelector('#chart svg')`), 'Server aus: Auswertung lädt');
  await open(base);
  step(await waitFor(`!!document.getElementById('new-form')`), 'Server aus: Start-URL "./" liefert die App');
  await open(base + 'settings.html');
  step(await waitFor(`document.getElementById('app-version')?.textContent === '${v1}'`), `Server aus: Einstellungen laden, Version ${v1}`);
  step(problems.length === 0, `Server aus: keine Fehler in der Konsole${problems.length ? ' – ' + problems.join(' | ') : ''}`);
  const uncached = await evaluate(`fetch('nicht-im-cache.txt').then(r => r.status, () => 'network-error')`);
  step(uncached === 503, `Gegenprobe: Server ist wirklich aus (nicht gecachte Datei → ${uncached})`);

  // New release on the server.
  const swFile = path.join(root, 'sw.js');
  const manifestFile = path.join(root, 'manifest.json');
  await writeFile(swFile, (await readFile(swFile, 'utf8')).replace(`APP_VERSION = '${v1}'`, `APP_VERSION = '${v2}'`));
  await writeFile(manifestFile, (await readFile(manifestFile, 'utf8')).replace(`"version": "${v1}"`, `"version": "${v2}"`));
  server = await startServer({ root: site, port, quiet: true });

  await open(base + 'index.html');
  await evaluate(`navigator.serviceWorker.getRegistration().then(r => r.update())`).catch(() => {});
  const waiting = await waitFor(`navigator.serviceWorker.getRegistration().then(r => !!r.waiting)`);
  step(waiting, 'Neue Version installiert, wartet');
  await open(base + 'index.html');
  step(await waitFor(`${menuVersion} === 'Version ${v1}'`), `Kein stiller Versionswechsel beim Neuladen (weiter ${v1})`);
  step(await waitFor(`document.getElementById('btn-update')?.textContent.includes('bereit')`), 'Menü zeigt "Update installieren (bereit)"');

  await evaluate(`document.getElementById('btn-update').click()`);
  await sleep(500);
  step(await waitFor(`${menuVersion} === 'Version ${v2}'`, 15000), `Update-Button: neu geladen in Version ${v2}`);
  step(await waitFor(`${titleVersion} === 'v${v2}'`), `Header zeigt nach dem Update v${v2}`);
  step(await waitFor(`[...document.querySelectorAll('.profile-name')].some(e => e.textContent === 'Offline-Test')`), 'Daten nach Update unverändert');
  const caches = await evaluate(`caches.keys()`);
  step(JSON.stringify(caches) === JSON.stringify([`${APP_ID}-v${v2}`]), `Alter Cache entfernt (${caches.join(', ')})`);

  }
  }
  }

  console.log(exitCode ? '\nBrowser: Fehler (siehe ✗).' : '\nBrowser: alles bestanden.');
} catch (err) {
  console.error(err);
  exitCode = 1;
} finally {
  ws.close();
  chrome.kill();
  await stopServer();
  await sleep(300);
  await rm(profile, { recursive: true, force: true }).catch(() => {});
  await rm(site, { recursive: true, force: true }).catch(() => {});
}
process.exit(exitCode);
