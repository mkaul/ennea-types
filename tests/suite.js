// Test definitions shared by tests/run-node.mjs (env 'any' only) and the
// in-browser self-test tests/index.html (all tests).
// Add tests for your own app logic here — keep pure logic Node-testable.
import { crc32, zip, unzip, isZip, isJunkEntry } from '../lib/zip.js';
import { planStoreMerge, sameValue } from '../lib/merge.js';
import { collectBackup, backupToZip, backupToJson, readBackupFile, planImport, applyImport } from '../lib/backup.js';
import { BACKUP_FORMAT, STORES } from '../lib/config.js';
import { STATEMENTS, PAIRS, SHEETS, QUESTIONS } from '../lib/items.js';
import { TYPES } from '../lib/types.js';
import { TYPE_NUMBERS, score, certainty, candidates, explainedTypes, answerHints, progress, nextOpen, cleanAnswers, cleanChoice } from '../lib/scoring.js';
import {
  CONDITIONS, rolesOf, roleKey, undecidedPairs, conditionOf, isResolved, ownConditions, openFollowUps, nextFollowUp, nextStep, whenText, ruleOf, viewsOf, shifts, reasonPattern,
} from '../lib/conditions.js';
import { encodePng, pngInfo, drawDefaultIcon } from '../tools/png.js';
import { plansOf, openPlans, donePlans, reviewDue, withoutPlans } from '../lib/plans.js';
import { getLang, setLang } from '../lib/i18n.js';
import { textRuleViolations } from './text-rules.js';
import { NEAR_MISSES, nearMissesOf } from '../lib/near-misses.js';

// Archive written by macOS `zip -r` — folder entry, UTF-8 name "grüße.txt",
// one DEFLATE and one STORED entry.
const FIXTURE_ZIP = 'UEsDBAoAAAAAAGJcTF0AAAAAAAAAAAAAAAAHAAAAb3JkbmVyL1BLAwQUAAAACABiXExdUSBJZiAAAADgAQAAEgAAAG9yZG5lci9ncsO8w59lLnR4dPNIzMnJVwhPzSlReNQwWcG96PCew/NTFbk8RsWHhTgAUEsDBAoAAAAAAGJcTF2DFtyMAQAAAAEAAAAMAAAAb3JkbmVyL2EudHh0eFBLAQIeAwoAAAAAAGJcTF0AAAAAAAAAAAAAAAAHAAAAAAAAAAAAEADtQQAAAABvcmRuZXIvUEsBAh4DFAAAAAgAYlxMXVEgSWYgAAAA4AEAABIAAAAAAAAAAQAAAKSBJQAAAG9yZG5lci9ncsO8w59lLnR4dFBLAQIeAwoAAAAAAGJcTF2DFtyMAQAAAAEAAAAMAAAAAAAAAAEAAACkgXUAAABvcmRuZXIvYS50eHRQSwUGAAAAAAMAAwCvAAAAoAAAAAAA';

const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const text = bytes => new TextDecoder().decode(bytes);

export const assert = {
  ok(cond, msg = 'erwartet: wahr') { if (!cond) throw new Error(msg); },
  equal(actual, expected, msg = '') {
    if (actual !== expected) throw new Error(`${msg} erwartet ${JSON.stringify(expected)}, bekommen ${JSON.stringify(actual)}`.trim());
  },
  deepEqual(actual, expected, msg = '') {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${msg} erwartet ${JSON.stringify(expected)}, bekommen ${JSON.stringify(actual)}`.trim());
  },
  async rejects(fn, pattern) {
    try { await fn(); } catch (err) {
      if (pattern && !pattern.test(err.message)) throw new Error(`falsche Fehlermeldung: ${err.message}`);
      return;
    }
    throw new Error('erwartet: Fehler');
  },
};

// In-memory stand-in for lib/db.js (same API subset backup.js uses).
export function memoryDb(initial = {}) {
  const stores = new Map(Object.keys(STORES).map(s => [s, new Map()]));
  for (const [store, records] of Object.entries(initial)) {
    for (const r of records) stores.get(store).set(r[STORES[store].keyPath], r);
  }
  return {
    async getAll(store) { return [...stores.get(store).values()]; },
    async count(store) { return stores.get(store).size; },
    async putMany(store, records) { for (const r of records) stores.get(store).set(r[STORES[store].keyPath], r); },
  };
}

const entry = (id, fields = {}) => ({ id, name: `Profil ${id}`, note: '', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', ...fields });

// Somebody who answers fully in line with one type and mildly against the rest.
export function answersFor(type) {
  return {
    ...Object.fromEntries(STATEMENTS.map((q, i) => {
      const agree = q.type === type ? 4 : i % 2;
      return [q.id, q.reversed ? 4 - agree : agree];
    })),
    ...Object.fromEntries(PAIRS.map((q, i) => [q.id, q.right.type === type ? 4 : q.left.type === type ? 0 : 1 + 2 * (i % 2)])),
  };
}

// "It depends" in every pair of type 8; clearly type 8 at work, never at home.
// Like in version 1.0.2: role answers without a stored condition.
export function profileWithRoles() {
  const answers = answersFor(5);
  const roleAnswers = {};
  for (const q of PAIRS.filter(e => [e.left.type, e.right.type].includes(8))) {
    answers[q.id] = 2;
    roleAnswers[roleKey('job', q.id)] = q.right.type === 8 ? 4 : 0;
    roleAnswers[roleKey('home', q.id)] = q.right.type === 8 ? 0 : 4;
  }
  return { id: 'p', name: 'Rollen', answers, choice: null, roles: { job: 'Beruf', home: 'Familie' }, roleAnswers };
}

// The same pairs, type 8 whenever there is enough strength.
export function profileWithConditions() {
  const { answers } = profileWithRoles();
  const conditions = Object.fromEntries(undecidedPairs(answers).map(q => [q.id, { reason: 'kraft', then: q.right.type === 8 ? 4 : 0 }]));
  return { id: 'c', name: 'Bedingungen', answers, choice: null, conditions };
}

// Runs fn with the content in the given language.
function inLanguage(lang, fn) {
  const before = getLang();
  setLang(lang, { persist: false });
  try { return fn(); } finally { setLang(before, { persist: false }); }
}

// Every text of the test content, in the current language.
const contentTexts = () => [
  ...STATEMENTS.map(q => q.text),
  ...PAIRS.flatMap(q => [q.situation, q.left.text, q.right.text, ...q.conditions.map(c => c.text)]),
  ...TYPES.flatMap(type => Object.values(type).flat()),
  ...CONDITIONS.flatMap(c => [c.question, c.when]),
];

export const tests = [
  {
    name: 'Aussagen auf der Mitte: freiwillige Bedingung zählt als Tendenz, nie als offen',
    run() {
      const [a, b] = STATEMENTS;
      const p = {
        answers: { [a.id]: 2, [b.id]: 2 },
        roles: { r: 'Beruf' },
        conditions: { [a.id]: { reason: 'anderes', text: 'ich Zeit habe', then: 4, tone: 'good' }, [b.id]: { reason: 'rolle' } },
        roleAnswers: { [`r:${b.id}`]: 0 },
      };
      assert.equal(openFollowUps(p).length, 0);
      assert.equal(openFollowUps({ answers: { [a.id]: 2 } }).length, 0, 'ohne Bedingung nichts offen');
      assert.deepEqual(ruleOf(p, a), [{ when: 'Wenn ich Zeit habe', text: 'trifft eher zu' }, { when: 'Sonst', text: 'trifft eher nicht zu' }]);
      assert.deepEqual(viewsOf(p).map(v => [v.name, v.count, v.statements]), [['Bedingung erfüllt', 1, 1], ['Bedingung nicht erfüllt', 1, 1], ['Beruf', 1, 1]]);
      const [met, unmet, role] = viewsOf(p);
      assert.deepEqual([met.answers[a.id], unmet.answers[a.id], role.answers[b.id]], [3, 1, 1]);
      assert.deepEqual(ownConditions(p).map(e => e.pairIds), [[a.id]]);
      assert.deepEqual(score(p.answers), score({ [a.id]: 2, [b.id]: 2 }), 'Gesamtwert unverändert');
      assert.equal(reasonPattern(p).total, 0);
      assert.equal(conditionOf({ answers: { [a.id]: 2 }, conditions: { [a.id]: { reason: 'kraft', then: 4 } } }, a.id), null, 'fertige Bedingungen gibt es nur bei Vergleichen');
      assert.equal(viewsOf({ ...p, answers: { [a.id]: 3, [b.id]: 1 } }).length, 0, 'gilt nur, solange die Mitte gewählt ist');
    },
  },
  {
    name: 'Zweisprachig: jeder Testinhalt steht auf Deutsch und Englisch da',
    run() {
      const de = inLanguage('de', contentTexts);
      const en = inLanguage('en', contentTexts);
      assert.equal(en.length, de.length);
      en.forEach((text, i) => {
        assert.ok(typeof text === 'string' && text.trim(), `Englisch fehlt zu: ${de[i]}`);
        assert.ok(text !== de[i], `nicht übersetzt: ${de[i]}`);
        assert.ok(!/[äöüß]/i.test(text.replace('Óscar', '')), `Umlaut im Englischen: ${text}`);
      });
    },
  },
  {
    name: 'Zweisprachig: Regeln und Kurven folgen der Sprache, Antworten bleiben',
    run() {
      const q = PAIRS.find(p => p.id === 'w25');
      const p = { answers: { w25: 2 }, conditions: { w25: { reason: 'kraft', then: 0 } } };
      inLanguage('en', () => {
        assert.deepEqual(ruleOf(p, q), [{ when: 'If I still have the energy for it', text: q.left.text }, { when: 'Otherwise', text: q.right.text }]);
        assert.equal(whenText({ reason: 'anderes', text: 'when I am rested.' }, q), 'If I am rested');
        assert.deepEqual(viewsOf(p).map(v => v.name), ['Condition met', 'Condition not met']);
      });
      inLanguage('de', () => assert.equal(ruleOf(p, q)[0].when, 'Wenn meine Kraft dafür noch reicht'));
    },
  },
  // ── ZIP ──────────────────────────────────────────────────────────────────
  { name: 'crc32: Standard-Prüfwert', async run() {
    assert.equal(crc32(new TextEncoder().encode('123456789')), 0xCBF43926);
  } },

  { name: 'zip → unzip: Text, Umlaute, Binär, leer, groß (deflate)', async run() {
    const binary = Uint8Array.from({ length: 300 }, (_, i) => (i * 37) & 255);
    const big = 'Wiederholung '.repeat(2000);
    const blob = await zip([
      { name: 'data.json', data: '{"a":1}' },
      { name: 'Ordner/Grüße äöü ß.txt', data: 'Umlaute: äöüÄÖÜß €' },
      { name: 'bin/x.bin', data: binary },
      { name: 'leer.txt', data: '' },
      { name: 'gross.txt', data: big },
    ]);
    assert.equal(blob.type, 'application/zip');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    assert.ok(isZip(bytes), 'Magic Bytes');
    assert.ok(bytes.length < big.length / 5, 'großer Text wurde komprimiert');
    const files = await unzip(blob);
    assert.deepEqual(files.map(f => f.name), ['data.json', 'Ordner/Grüße äöü ß.txt', 'bin/x.bin', 'leer.txt', 'gross.txt']);
    assert.equal(text(files[1].bytes), 'Umlaute: äöüÄÖÜß €');
    assert.deepEqual([...files[2].bytes], [...binary]);
    assert.equal(files[3].bytes.length, 0);
    assert.equal(text(files[4].bytes), big);
  } },

  { name: 'unzip: Archiv von macOS `zip` (Ordner, UTF-8, deflate+stored)', async run() {
    const files = await unzip(b64(FIXTURE_ZIP));
    assert.deepEqual(files.map(f => f.name.normalize('NFC')), ['ordner/grüße.txt', 'ordner/a.txt']);
    assert.equal(text(files[0].bytes), 'Hallo Welt – Grüße!\n'.repeat(20));
    assert.equal(text(files[1].bytes), 'x');
  } },

  { name: 'unzip: beschädigte / abgeschnittene Datei wird erkannt', async run() {
    const bytes = new Uint8Array(await (await zip([{ name: 'a.txt', data: 'Hallo Welt, Hallo Welt' }], { compress: false })).arrayBuffer());
    const corrupt = bytes.slice();
    corrupt[35] ^= 0xFF; // inside the payload
    await assert.rejects(() => unzip(corrupt), /Prüfsumme/);
    await assert.rejects(() => unzip(bytes.slice(0, bytes.length - 30)), /ZIP/);
    await assert.rejects(() => unzip(new TextEncoder().encode('kein zip')), /ZIP/);
  } },

  { name: 'isJunkEntry: macOS-Metadaten', async run() {
    assert.ok(isJunkEntry('__MACOSX/x/._data.json'));
    assert.ok(isJunkEntry('ordner/.DS_Store'));
    assert.ok(isJunkEntry('ordner/._data.json'));
    assert.ok(!isJunkEntry('ordner/data.json'));
  } },

  // ── Merge ────────────────────────────────────────────────────────────────
  { name: 'merge: neu / ergänzen / ändern / nie leeren', async run() {
    const local = [entry('a', { note: 'lokal' }), entry('b', { note: '' }), entry('c', { name: 'C', note: 'bleibt' })];
    const imported = [
      entry('a', { note: 'importiert', updatedAt: '2026-02-01T00:00:00.000Z' }),
      entry('b', { note: 'ergänzt' }),
      entry('c', { name: 'C', note: '' }),             // blank → never blanks local
      entry('d', { note: 'neu' }),
    ];
    const { adds, changes, unchanged } = planStoreMerge(local, imported, { keyPath: 'id' });
    assert.deepEqual(adds.map(a => a.key), ['d']);
    assert.deepEqual(changes.map(c => [c.key, c.filled, c.updated]), [['a', [], ['note']], ['b', ['note'], []]]);
    assert.equal(unchanged, 1);
    assert.equal(changes[0].record.note, 'importiert');
    assert.equal(changes[0].record.updatedAt, '2026-02-01T00:00:00.000Z');
    assert.equal(changes[0].localNewer, false);
  } },

  { name: 'merge: lokal neuer wird erkannt', async run() {
    const local = [entry('a', { note: 'neu', updatedAt: '2026-03-01T00:00:00.000Z' })];
    const imported = [entry('a', { note: 'alt', updatedAt: '2026-01-01T00:00:00.000Z' })];
    const [change] = planStoreMerge(local, imported, { keyPath: 'id' }).changes;
    assert.ok(change.localNewer);
    assert.equal(change.record.updatedAt, '2026-03-01T00:00:00.000Z', 'Zeitstempel bleibt der neuere');
  } },

  { name: 'merge: idempotent (zweiter Durchlauf ohne Änderungen)', async run() {
    const local = [entry('a', { note: 'x' })];
    const imported = [entry('a', { note: 'y', updatedAt: '2026-05-01T00:00:00.000Z' }), entry('b')];
    const plan = planStoreMerge(local, imported, { keyPath: 'id' });
    const after = [...plan.adds, ...plan.changes].map(i => i.record);
    const again = planStoreMerge(after, imported, { keyPath: 'id' });
    assert.equal(again.adds.length + again.changes.length, 0);
  } },

  { name: 'sameValue: Objekte, Arrays, Blobs', async run() {
    assert.ok(sameValue({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] }));
    assert.ok(!sameValue({ a: 1 }, { a: 1, b: 2 }));
    assert.ok(!sameValue([1], { 0: 1 }));
    assert.ok(sameValue(new Blob(['abc'], { type: 'text/plain' }), new Blob(['xyz'], { type: 'text/plain' })));
    assert.ok(!sameValue(new Blob(['abc']), new Blob(['abcd'])));
  } },

  // ── Backup ───────────────────────────────────────────────────────────────
  { name: 'Backup: ZIP-Rundreise mit Anhang', async run() {
    const png = new Blob([new Uint8Array([137, 80, 78, 71, 1, 2, 3])], { type: 'image/png' });
    const source = memoryDb({ profiles: [entry('a', { attachment: { name: 'bild.png', type: 'image/png', size: png.size, blob: png } }), entry('b')] });
    const envelope = await collectBackup(source, { appVersion: '9.9.9' });
    assert.equal(envelope.format, BACKUP_FORMAT);
    const file = new File([await backupToZip(envelope)], 'backup.zip');

    const restored = await readBackupFile(file);
    const target = memoryDb();
    const sections = await planImport(restored, target);
    assert.equal(sections[0].items.length, 2);
    assert.equal(await applyImport(sections, target), 2);

    const [a] = (await target.getAll('profiles')).filter(r => r.id === 'a');
    assert.ok(a.attachment.blob instanceof Blob, 'Anhang ist wieder ein Blob');
    assert.equal(a.attachment.blob.type, 'image/png');
    assert.deepEqual([...new Uint8Array(await a.attachment.blob.arrayBuffer())], [137, 80, 78, 71, 1, 2, 3]);

    const again = await planImport(await readBackupFile(file), target);
    assert.equal(again[0].items.length, 0, 'zweiter Import ändert nichts');
  } },

  { name: 'Backup: JSON-Rundreise (Anhang als Base64)', async run() {
    const blob = new Blob(['Anhang äöü'], { type: 'text/plain' });
    const source = memoryDb({ profiles: [entry('a', { attachment: { name: 'a.txt', type: 'text/plain', size: blob.size, blob } })] });
    const json = await backupToJson(await collectBackup(source));
    const parsed = JSON.parse(await json.text());
    assert.equal(typeof parsed.stores.profiles[0].attachment.blob.$blob.base64, 'string');
    const restored = await readBackupFile(new File([json], 'x.json'));
    assert.equal(await restored.stores.profiles[0].attachment.blob.text(), 'Anhang äöü');
  } },

  { name: 'Backup: von Finder neu gezippt (Unterordner + __MACOSX)', async run() {
    const blob = new Blob(['xyz'], { type: 'text/plain' });
    const original = await backupToZip(await collectBackup(memoryDb({ profiles: [entry('a', { attachment: { name: 'a.txt', type: 'text/plain', size: 3, blob } })] })));
    const rezipped = await zip([
      ...(await unzip(original)).map(f => ({ name: `Sicherung/${f.name}`, data: f.bytes })),
      { name: '__MACOSX/Sicherung/._data.json', data: 'junk' },
      { name: 'Sicherung/.DS_Store', data: 'junk' },
    ]);
    const restored = await readBackupFile(new File([rezipped], 'Sicherung.zip'));
    assert.equal(await restored.stores.profiles[0].attachment.blob.text(), 'xyz');
  } },

  { name: 'Backup: fremde, neuere und kaputte Dateien werden abgelehnt', async run() {
    const foreign = new File([JSON.stringify({ format: 'andere-app-backup', app: 'Andere App', schemaVersion: 1, stores: {} })], 'x.json');
    await assert.rejects(() => readBackupFile(foreign), /Andere App/);
    const newer = new File([JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: 999, stores: {} })], 'x.json');
    await assert.rejects(() => readBackupFile(newer), /neueren App-Version/);
    await assert.rejects(() => readBackupFile(new File(['kaputt'], 'x.json')), /weder/);
  } },

  // ── Test content ─────────────────────────────────────────────────────────
  { name: 'Aussagen: 54, je Typ vier zustimmend und zwei umgekehrt', async run() {
    assert.equal(STATEMENTS.length, 54);
    for (const t of TYPE_NUMBERS) {
      const own = STATEMENTS.filter(q => q.type === t);
      assert.deepEqual([own.length, own.filter(q => q.reversed).length], [6, 2], `Typ ${t}:`);
    }
    assert.ok(STATEMENTS.every(q => q.ipip === null || /^[A-Z]\d+$/.test(q.ipip)), 'IPIP-Nummern');
  } },

  { name: 'Vergleiche: jeder Typ einmal gegen jeden, viermal links, viermal rechts', async run() {
    assert.equal(PAIRS.length, 36);
    const met = new Set(PAIRS.map(q => [q.left.type, q.right.type].sort().join('-')));
    assert.equal(met.size, 36, 'verschiedene Paarungen');
    for (const t of TYPE_NUMBERS) {
      assert.deepEqual([PAIRS.filter(q => q.left.type === t).length, PAIRS.filter(q => q.right.type === t).length], [4, 4], `Typ ${t}:`);
      const texts = PAIRS.flatMap(q => [q.left, q.right]).filter(e => e.type === t).map(e => e.text);
      assert.equal(new Set(texts).size, 8, `Typ ${t}: acht verschiedene Sätze`);
    }
    assert.equal(new Set(PAIRS.map(q => q.situation)).size, 36, 'verschiedene Situationen');
    assert.ok(PAIRS.every(q => q.situation && q.left.text && q.right.text && /^[wx]$/.test(q.id[0]) && q.id.slice(1) === `${q.left.type}${q.right.type}`), 'vollständig, Id passt zu den Typen');
  } },

  { name: 'Seiten: 6 + 4 + Selbstabgleich, je Aussagenseite jeder Typ einmal, Ids eindeutig', async run() {
    assert.deepEqual(SHEETS.map(s => s.part), [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 3]);
    assert.deepEqual(SHEETS.flatMap(s => s.questions.map(q => q.id)), QUESTIONS.map(q => q.id));
    for (const s of SHEETS.filter(e => e.part === 1)) {
      assert.deepEqual(s.questions.map(q => q.type).sort(), TYPE_NUMBERS, `Seite ${s.page}:`);
      assert.ok(s.questions.some(q => q.reversed), `Seite ${s.page}: enthält eine umgekehrte Aussage`);
    }
    assert.equal(new Set(QUESTIONS.map(q => q.id)).size, 90);
    // Saved profiles refer to these ids. A change here breaks old files.
    assert.deepEqual([STATEMENTS[0].id, STATEMENTS[53].id, PAIRS[0].id, PAIRS[35].id], ['a1b', 'a7a', 'w45', 'w15']);
  } },

  // Reports every broken rule at once, for editing the texts by hand.
  { name: 'Typtexte: alle Regeln eingehalten, Deutsch und Englisch', async run() {
    assert.equal(TYPES.length, 9);
    const found = ['de', 'en'].flatMap(lang => inLanguage(lang, () => textRuleViolations(TYPES, lang)));
    assert.ok(!found.length, `${found.length} Regelverletzung${found.length === 1 ? '' : 'en'}:\n${found.map((m, i) => `      ${i + 1}. ${m}`).join('\n')}`);
  } },

  // Whether the targets exist is checked by tools/check-links.mjs (network).
  { name: 'Near Misses: je Typ zwei Links aus verschiedenen Karten, keiner doppelt', run() {
    assert.equal(NEAR_MISSES.length, 9);
    assert.ok(NEAR_MISSES.every(list => list.length === 2 && list[0][0] !== list[1][0] && list.flat().every(Boolean)));
    assert.equal(new Set(NEAR_MISSES.flat().map(([map, id]) => `${map}#${id}`)).size, 18);
    assert.equal(nearMissesOf(9)[0].href, 'https://mkaul.github.io/near-misses/map-nonduality.html?lang=de#einverstanden');
    assert.deepEqual(inLanguage('en', () => nearMissesOf(9)[0]), {
      href: 'https://mkaul.github.io/near-misses/map-nonduality.html?lang=en#einverstanden', title: 'Agreeing with everything', map: 'Nonduality' });
  } },

  { name: 'Typtexte: Regelverletzungen werden erkannt und benannt', async run() {
    // Nine sound texts; each case breaks one of them.
    const sound = Array.from({ length: 9 }, (_, i) => {
      const x = 'abcdefghi'[i];
      return {
        name: `Name${x}`, motive: 'Motiv', portrait: ['Erster Absatz.', 'Zweiter Absatz.'], strengths: 'Stärken', pressure: 'Druck', question: 'Frage?', contrast: 'Typ 1 ist anders.',
        fixation: 'Du glaubst insgeheim, dass etwas fehlt. Also sorgst du vor.', block: 'Dadurch bleibt etwas aus.',
        signs: [`„Gedanke ${x}“`, `Verhalten ${x}.`, `Wirkung ${x}.`],
        direction: `Vom Halten zum Teilen ${x}. Deine Kraft bleibt dir. Dazu kommt die Freiheit, auch andere um etwas zu bitten.`,
        step: `Wenn ich zögere, dann sage ich ${x}.`,
        path: `Tue ich das gern, oder damit Ruhe ist ${x}?`,
      };
    });
    const check = (n, patch) => textRuleViolations(sound.map((e, i) => (i === n - 1 ? { ...e, ...patch } : e)), 'de');
    assert.deepEqual(check(1, {}), []);
    const long = check(8, { direction: `${sound[7].direction} Übergriffigkeit oder gar Kontrolle fallen weg. Führungsqualitäten bleiben.` });
    assert.equal(long.length, 3, long.join(' | '));
    assert.ok(/„gleiche Gewichtung“.*direction.*Typ 8 hat hier \d+ Zeichen, die anderen haben \d+ bis \d+/.test(long[0]), long[0]);
    assert.ok(/„Die Richtung nimmt nichts weg“.*Nur Typ 8 .*„fallen weg“/.test(long[1]), long[1]);
    assert.ok(/„gleicher Aufbau“.*direction.*Typ 8/.test(long[2]), long[2]);
    for (const [rule, patch] of [
      ['vollständig', { block: ' ' }],
      ['gleiche Gewichtung', { contrast: 'x'.repeat(80) }],
      ['Die Richtung nimmt nichts weg', { direction: 'Vom Halten zum Teilen. Deine Kraft bleibt dir. Dazu kommt, dass du nicht mehr so streng mit dir und anderen bist.' }],
      ['gleicher Aufbau', { step: 'Ich sage morgen etwas.' }],
      ['gleicher Aufbau', { path: 'Du sagst Ja, damit Ruhe ist.' }],
      ['gleicher Aufbau', { signs: ['Gedanke', 'Verhalten.', 'Wirkung.'] }],
      ['Der Selbstabgleich verrät den Typ nicht', { block: 'Als Typ bleibt etwas aus.' }],
      ['Der Selbstabgleich verrät den Typ nicht', { block: 'Durch das namec bleibt etwas aus.' }],
      ['kein Satz doppelt', { step: sound[0].step }],
    ]) {
      const found = check(3, patch);
      assert.ok(found.length === 1 && found[0].startsWith(`Regel „${rule}“`), `${rule}: ${found.join(' | ') || 'nicht erkannt'}`);
    }
  } },

  { name: 'Ergebnis: Die eigene Wahl bestimmt, welcher Typ erklärt wird', async run() {
    const clear = { level: 'clear', leading: [5] };
    const close = { level: 'close', leading: [5, 4] };
    const open = { level: 'open', leading: [1, 2, 3, 4] };
    assert.deepEqual(explainedTypes(clear, 5), { chosen: 5, others: [] });
    assert.deepEqual(explainedTypes(close, 4), { chosen: 4, others: [5] });
    assert.deepEqual(explainedTypes(clear, 9), { chosen: 9, others: [5] }, 'andere Wahl als der Test:');
    assert.deepEqual(explainedTypes(open, 9), { chosen: 9, others: [] }, 'kein Typ vorn, aber gewählt:');
    for (const choice of [null, undefined, 0, 12]) {
      assert.deepEqual(explainedTypes(close, choice), { chosen: null, others: [5, 4] }, `Wahl ${choice}:`);
      assert.deepEqual(explainedTypes(open, choice), { chosen: null, others: [] }, `Wahl ${choice}, kein Typ vorn:`);
    }
  } },

  // ── Scoring ──────────────────────────────────────────────────────────────
  { name: 'Auswertung: gleiche Antworten überall bevorzugen keinen Typ', async run() {
    for (const v of [0, 1, 2, 3, 4]) {
      const answers = Object.fromEntries(STATEMENTS.map(q => [q.id, v]));
      const totals = score(answers).map(e => e.total);
      assert.ok(totals.every(t => Math.abs(t - totals[0]) < 1e-9), `alle „${v}“: ${totals}`);
      assert.equal(certainty(answers).level, 'open');
      assert.deepEqual(answerHints(answers), ['uniform']);
    }
    for (const v of [0, 1, 2, 3, 4]) {
      const totals = score(Object.fromEntries(PAIRS.map(q => [q.id, v]))).map(e => e.pairs);
      assert.ok(totals.every(t => Math.abs(t - 50) < 1e-9), `immer Seite ${v}: ${totals}`);
    }
  } },

  { name: 'Auswertung: Umkehrung, Grenzen 0 und 100, offene Fragen', async run() {
    for (const t of TYPE_NUMBERS) {
      const s = score(answersFor(t));
      assert.deepEqual([s[t - 1].statements, s[t - 1].pairs, s[t - 1].total], [100, 100, 100], `Typ ${t}:`);
      assert.ok(s.every(e => e.type === t || e.total < 50), `Typ ${t}: andere darunter`);
    }
    assert.ok(score({}).every(e => e.total === null), 'ohne Antworten kein Wert');
    assert.equal(score({ a1a: 4 })[0].total, 100, 'offene Fragen drücken den Wert nicht');
    assert.equal(score({ a1e: 4 })[0].total, 0, 'umgekehrte Aussage');
    assert.deepEqual(score({ w12: 4 }).slice(0, 2).map(e => e.pairs), [0, 100], 'klar rechts zählt für den rechten Typ');
    assert.deepEqual(score({ w12: 2 }).slice(0, 2).map(e => e.pairs), [50, 50], '„kommt darauf an“ zählt für beide gleich');
    assert.deepEqual(cleanAnswers({ v12: 3 }), {}, 'Antworten auf die Paare aus Version 1.0.0 zählen nicht mehr');
    assert.deepEqual(cleanAnswers({ w23: 3, x23: 1, w25: 2 }), { x23: 1, w25: 2 }, 'neu geschriebenes Paar: alte Antwort zählt nicht');
    assert.deepEqual(cleanAnswers({ a1a: 4, a1b: 5, a1c: '3', w12: 4, w31: 1, w14: 5, fremd: 1, __proto__: 1 }), { a1a: 4, w12: 4 });
    assert.deepEqual([0, 5, 9, 10, -1, '3', null, undefined].map(cleanChoice), [0, 5, 9, null, null, null, null, null]);
  } },

  { name: 'Sicherheit: eindeutig, knapp und offen werden unterschieden', async run() {
    for (const t of TYPE_NUMBERS) {
      const c = certainty(answersFor(t));
      assert.deepEqual([c.level, c.leading], ['clear', [t]], `Typ ${t}:`);
    }
    const two = { ...answersFor(5) };
    for (const q of STATEMENTS.filter(e => e.type === 4)) two[q.id] = q.reversed ? 0 : 4;
    for (const q of PAIRS) if ([q.left.type, q.right.type].includes(4)) two[q.id] = q.right.type === 4 ? 4 : 0;
    two.w45 = 2;
    const c = certainty(two);
    assert.deepEqual([c.level, [...c.leading].sort()], ['close', [4, 5]]);
    assert.ok(Math.abs(c.shares.reduce((a, b) => a + b, 0) - 1) < 1e-9, 'Anteile ergeben 1');
    assert.deepEqual(certainty(two), c, 'gleiche Antworten, gleiches Ergebnis');
    assert.equal(certainty({}).level, 'none');
    assert.equal(certainty({ a1a: 4 }).level, 'none');
  } },

  { name: 'Selbstabgleich: drei bis fünf Kandidaten, Reihenfolge fest je Profil', async run() {
    const list = candidates(answersFor(7), 'profil-a');
    assert.ok(list.length === 3 && list.includes(7), String(list));
    assert.deepEqual(candidates(answersFor(7), 'profil-a'), list);
    const positions = new Set(Array.from({ length: 40 }, (_, i) => candidates(answersFor(7), `p${i}`).indexOf(7)));
    assert.equal(positions.size, 3, 'der führende Typ steht nicht immer an derselben Stelle');
    assert.equal(candidates(Object.fromEntries(STATEMENTS.map(q => [q.id, 2])), 'x').length, 5);
    assert.deepEqual(candidates({}, 'x'), []);
  } },

  { name: 'Hinweise: Mitte, Ja-Sagen, eine Seite, Widerspruch der Teile', async run() {
    const fill = fn => Object.fromEntries(QUESTIONS.map((q, i) => [q.id, fn(q, i)]));
    assert.deepEqual(answerHints(answersFor(3)), []);
    assert.deepEqual(answerHints({ a1a: 2 }), [], 'erst bei vollständigen Teilen');
    assert.ok(answerHints(fill((q, i) => (q.left ? i % 4 : i % 5 < 3 ? 2 : i % 5))).includes('middle'));
    assert.ok(answerHints(fill((q, i) => (q.left ? i % 4 : 3 + (i % 2)))).includes('agreeing'));
    assert.ok(answerHints(fill((q, i) => (q.left ? i % 4 : i % 2))).includes('disagreeing'));
    assert.ok(answerHints({ ...answersFor(3), ...Object.fromEntries(PAIRS.map(q => [q.id, 4])) }).includes('side'));
    const undecided = n => answerHints({ ...answersFor(3), ...Object.fromEntries(PAIRS.map((q, i) => [q.id, i < n ? 2 : 4])) });
    assert.deepEqual(undecided(12), ['undecided'], 'ab einem Drittel „kommt darauf an“');
    assert.deepEqual(undecided(11), ['side'], '„kommt darauf an“ zählt zu keiner Seite');
    const flipped = answersFor(3);
    for (const q of PAIRS) flipped[q.id] = 4 - flipped[q.id];
    assert.deepEqual(answerHints(flipped), ['parts']);
  } },

  { name: 'Bedingungen: vier je Vergleich, jeder Typ gleich oft', async run() {
    const all = PAIRS.flatMap(q => q.conditions);
    for (const q of PAIRS) assert.equal(new Set(q.conditions.map(c => c.type)).size, 4, q.id);
    for (const t of TYPE_NUMBERS) assert.equal(all.filter(c => c.type === t).length, 16, `Typ ${t}:`);
    // Has to fit after "ob …" and after "Wenn …".
    for (const { text } of all) assert.ok(text.length <= 45 && !/[.?!…]$|^(ob|wenn|falls)\b/i.test(text), text);
    // "Met" is the favourable case (a rough check by typical words).
    for (const { text } of all) assert.ok(!/streit|ungerecht|unberechtigt|erschöpft|angespannt|unruhig|scheitert/i.test(text), text);
  } },

  { name: 'Bedingungen: neun Fragen, eine je Typ, gleich gebaut', async run() {
    assert.deepEqual(CONDITIONS.map(c => c.type), TYPE_NUMBERS);
    assert.equal(new Set(CONDITIONS.map(c => c.id)).size, 9);
    assert.ok(CONDITIONS.every(c => c.question.endsWith('?') && c.question.length <= 32 && /^Wenn .+[^.]$/.test(c.when)));
    // Ids are stored in profiles.
    assert.equal(CONDITIONS.map(c => c.id).join(), 'fair,person,erfolg,anliegen,kraft,verlass,lust,selbst,frieden');
  } },

  { name: 'Bedingungen: zwei Kurven, Gesamtwert bleibt unverändert', async run() {
    const p = profileWithConditions();
    const views = viewsOf(p);
    assert.deepEqual(views.map(v => [v.kind, v.count]), [['met', 8], ['unmet', 8]]);
    assert.deepEqual([p.answers, ...views.map(v => v.answers)].map(a => score(a)[7].pairs), [50, 100, 0]);
    assert.deepEqual(views.map(v => shifts(p, v.answers)[0]), [{ type: 8, diff: 25 }, { type: 8, diff: -25 }]);
    assert.deepEqual(score(views[0].answers).map(e => e.statements), score(p.answers).map(e => e.statements), 'Aussagen gelten immer');
    // Decided later on: the condition no longer counts, but stays stored.
    const [first] = undecidedPairs(p.answers);
    const decided = { ...p, answers: { ...p.answers, [first.id]: 1 } };
    assert.equal(conditionOf(decided, first.id), null);
    assert.deepEqual(viewsOf(decided).map(v => [v.count, v.answers[first.id]]), [[7, 1], [7, 1]]);
    assert.deepEqual([viewsOf({}), viewsOf(undefined), viewsOf({ answers: p.answers })], [[], [], []]);
  } },

  { name: 'Bedingungen: Regeln im Wortlaut, eigene Worte, keine Seite', async run() {
    const q = PAIRS.find(e => e.id === 'w25');
    const rule = (condition, more = {}) => ruleOf({ answers: { w25: 2 }, conditions: { w25: condition }, ...more }, q);
    assert.deepEqual(rule({ reason: 'kraft', then: 0 }), [{ when: 'Wenn meine Kraft dafür noch reicht', text: q.left.text }, { when: 'Sonst', text: q.right.text }]);
    assert.equal(rule({ reason: 'frieden', then: 0 })[0].when, 'Wenn es friedlich bleibt', 'früher gewählt, heute hier nicht mehr angeboten');
    assert.equal(rule({ reason: 'anderes', then: 4, text: 'wenn ich ausgeschlafen bin.' })[0].when, 'Wenn ich ausgeschlafen bin');
    assert.equal(whenText({ reason: 'anderes', text: '' }, q), 'Wenn die Bedingung erfüllt ist');
    assert.deepEqual(rule({ reason: 'keine' }), []);
    const roles = { roles: { a: 'Beruf', b: 'Chor', c: 'Verein' }, roleAnswers: { [roleKey('a', 'w25')]: 4, [roleKey('b', 'w25')]: 1, [roleKey('c', 'w25')]: 2 } };
    assert.deepEqual(rule({ reason: 'rolle' }, roles), [{ when: 'Rolle Beruf', text: q.right.text }, { when: 'Rolle Chor', text: q.left.text }]);
    // Another reason chosen later: role answers no longer count.
    assert.deepEqual(viewsOf({ answers: { w25: 2 }, conditions: { w25: { reason: 'kraft', then: 0 } }, ...roles }).map(v => v.kind), ['met', 'unmet']);
    assert.deepEqual(viewsOf({ answers: { w25: 2 }, conditions: { w25: { reason: 'anderes', then: 0, text: 'x' } } }), [], 'eigene Worte nur in den Regeln');
    for (const broken of [{ reason: 'x', then: 0 }, { reason: 'kraft', then: 3 }, { reason: 'kraft' }, { reason: 'anderes', text: 5 }, 'kraft', null]) assert.deepEqual(rule(broken), [], JSON.stringify(broken));
  } },

  { name: 'Bedingungen: eigene Worte zählen erst eingeordnet, ungünstige umgekehrt', async run() {
    const answers = { w25: 2, w58: 2, w81: 2 };
    const own = (then, tone, text = 'ich ausgeschlafen bin') => ({ reason: 'anderes', then, text, ...(tone ? { tone } : {}) });
    const met = w25 => viewsOf({ answers, conditions: { w25 } }).map(v => v.answers.w25);
    assert.deepEqual([met(own(0)), met(own(0, 'neutral')), met(own(0, 'sehr'))], [[], [], []]);
    assert.deepEqual([met(own(0, 'good')), met(own(0, 'bad'))], [[0, 4], [4, 0]], 'erfüllt = günstiger Fall');
    assert.deepEqual(met({ reason: 'kraft', then: 0, tone: 'bad' }), [0, 4], 'nur bei eigenen Worten');
    // The same words are asked once.
    const p = { answers, conditions: { w25: own(0, 'good'), w58: own(4, 'good', 'Wenn ich ausgeschlafen bin.'), w81: own(0, null, 'es regnet') } };
    assert.deepEqual(ownConditions(p).map(e => [e.when, e.pairIds.join(), e.tone]), [['Wenn ich ausgeschlafen bin', 'w58,w25', 'good'], ['Wenn es regnet', 'w81', null]]);
    assert.equal(ownConditions({ ...p, conditions: { ...p.conditions, w58: own(4) } })[0].tone, null, 'uneinheitlich: noch einmal fragen');
    assert.deepEqual([ownConditions({}), ownConditions({ answers, conditions: { w25: { reason: 'anderes', text: 'x' } } })], [[], []]);
  } },

  { name: 'Bedingungen: offene Nachfragen und nächster Schritt', async run() {
    const p = profileWithConditions();
    const ids = undecidedPairs(p.answers).map(q => q.id);
    assert.deepEqual([openFollowUps(p).length, nextFollowUp(p), nextStep(p)], [0, null, 'self-check']);
    const half = { ...p, conditions: { ...p.conditions, [ids[2]]: { reason: 'kraft' }, [ids[5]]: undefined, [ids[6]]: { reason: 'keine' } } };
    assert.deepEqual(openFollowUps(half).map(q => q.id), [ids[2], ids[5]]);
    assert.deepEqual([nextFollowUp(half).id, nextFollowUp(half, ids[2]).id, nextFollowUp(half, ids[5]).id], [ids[2], ids[5], ids[2]]);
    assert.equal(isResolved(half, ids[6]), true, 'keine Seite passt');
    assert.equal(nextStep({ answers: {} }), 'questions');
    assert.equal(nextStep(half), 'follow-ups');
    assert.equal(nextStep({ ...half, choice: 0 }), 'done', 'Nachfragen sind freiwillig');
    assert.equal(nextStep({ answers: answersFor(5), choice: null }), 'self-check');
  } },

  { name: 'Bedingungen: was den Ausschlag gibt, erst ab genug Antworten', async run() {
    const p = profileWithConditions();
    assert.deepEqual([reasonPattern(p).total, reasonPattern(p).top, reasonPattern(p).agrees], [8, 5, true]);
    assert.ok(reasonPattern(p).offered.every((n, i) => n >= reasonPattern(p).counts[i]), 'nie öfter genannt als angeboten');
    const ids = undecidedPairs(p.answers).map(q => q.id);
    const named = reasons => reasonPattern({ ...p, conditions: Object.fromEntries(reasons.map((reason, i) => [ids[i], { reason, then: 0 }])) });
    assert.deepEqual([named(['kraft', 'kraft', 'kraft', 'kraft']).enough, named(['kraft', 'kraft', 'kraft', 'kraft']).top], [false, null], 'zu wenige');
    assert.equal(named(['kraft', 'kraft', 'kraft', 'lust', 'lust', 'lust']).top, null, 'Gleichstand');
    assert.equal(named(['kraft', 'kraft', 'lust', 'fair', 'person']).top, null, 'nur zweimal');
    assert.deepEqual([named(['erfolg', 'erfolg', 'erfolg', 'lust', 'anderes', 'fair']).top, named(['erfolg', 'erfolg', 'erfolg', 'lust', 'anderes', 'fair']).agrees], [3, false]);
  } },

  { name: 'Rollen: eigene Kurve je Rolle, auch aus Version 1.0.2', async run() {
    const p = profileWithRoles();
    assert.deepEqual(viewsOf(p).map(v => [v.key, v.name, v.count, score(v.answers)[7].pairs]), [['role:job', 'Beruf', 8, 100], ['role:home', 'Familie', 8, 0]]);
    assert.equal(openFollowUps(p).length, 0, 'gelten als beantwortet');
    const broken = { ...p, roles: { a: 5, b: ' ', c: ' Chor ' }, roleAnswers: { [roleKey('c', 'w78')]: 9 } };
    assert.deepEqual(rolesOf(broken), [{ id: 'c', name: 'Chor' }]);
    assert.deepEqual(viewsOf(broken), []);
  } },

  { name: 'Bedingungen und Rollen: Export, Import und ältere Sicherungen', async run() {
    const p = { ...entry('p'), ...profileWithRoles(), conditions: { w78: { reason: 'anderes', then: 0, text: 'ich Zeit habe' } } };
    const read = await readBackupFile(new File([await backupToZip(await collectBackup(memoryDb({ profiles: [p] })))], 'x.zip'));
    assert.deepEqual(read.stores.profiles, [p]);
    // Two devices, each with something of its own: both survive.
    const other = { ...p, roles: { club: 'Verein' }, roleAnswers: { [roleKey('club', 'w78')]: 3 }, conditions: { w58: { reason: 'lust', then: 4 } } };
    const [{ record }] = planStoreMerge([p], [other], { keyPath: 'id' }).changes;
    assert.deepEqual(Object.keys(record.roles), ['job', 'home', 'club']);
    assert.equal(Object.keys(record.roleAnswers).length, 17);
    assert.deepEqual(Object.keys(record.conditions), ['w78', 'w58']);
    for (const schemaVersion of [1, 2, 3, 4]) {
      const old = await readBackupFile(new File([JSON.stringify({ format: BACKUP_FORMAT, schemaVersion, stores: { profiles: [entry('a', { answers: { a1a: 4 } })] } })], 'x.json'));
      assert.deepEqual([old.stores.profiles[0].answers, viewsOf(old.stores.profiles[0]), plansOf(old.stores.profiles[0])], [{ a1a: 4 }, [], []]);
    }
  } },

  { name: 'Vorsätze: offen bis ausprobiert, gefragt wird ab dem nächsten Tag', async run() {
    const at = (day, hour = 12) => new Date(2026, 11, day, hour).toISOString();
    const p = { plans: {
      a: { type: 5, text: ' Wenn A, dann B. ', createdAt: at(1), tried: 'yes', note: 'ging gut', reviewedAt: at(3) },
      b: { type: 5, text: 'Wenn C, dann D.', createdAt: at(5, 23) },
      c: { type: 77, text: 'Wenn E, dann F.', createdAt: at(4), tried: 'no', reviewedAt: at(8) },
      d: { text: '  ' }, e: null, f: { type: 1, text: 'kaputt', createdAt: 'gestern', tried: 'vielleicht', note: 7 },
    } };
    assert.deepEqual(plansOf(p).map(e => e.id), ['b', 'c', 'a', 'f'], 'neueste zuerst, Leeres fällt weg:');
    assert.deepEqual(openPlans(p).map(e => e.id), ['b', 'c', 'f'], '„noch nicht“ bleibt offen:');
    assert.deepEqual(donePlans(p).map(e => [e.text, e.note]), [['Wenn A, dann B.', 'ging gut']]);
    assert.deepEqual([plansOf(p)[1].type, plansOf(p)[3].tried, plansOf(p)[3].note, plansOf(p)[3].createdAt], [null, null, '', null]);
    const [b, c, a, f] = plansOf(p);
    assert.equal(reviewDue(b, new Date(2026, 11, 5, 23, 59)), false, 'am selben Tag');
    assert.equal(reviewDue(b, new Date(2026, 11, 6, 0, 1)), true, 'am nächsten Kalendertag');
    assert.equal(reviewDue(c, new Date(2026, 11, 8, 20)), false, 'nach „noch nicht“ am selben Tag');
    assert.equal(reviewDue(c, new Date(2026, 11, 9)), true, 'nach „noch nicht“ am nächsten Tag');
    assert.equal(reviewDue(a, new Date(2027, 0, 1)), false, 'schon ausprobiert');
    assert.equal(reviewDue(f), true, 'ohne Datum');
    assert.deepEqual([plansOf({}), plansOf(undefined)], [[], []]);
  } },

  { name: 'Vorsätze: Import verliert keinen Rückblick, Datei zum Weitergeben ohne sie', async run() {
    const plan = { type: 5, text: 'Wenn A, dann B.', createdAt: '2026-12-01T10:00:00.000Z' };
    const review = { tried: 'yes', note: 'ging gut', reviewedAt: '2026-12-03T10:00:00.000Z' };
    const reviewed = { ...entry('p'), updatedAt: '2026-12-03T10:00:00.000Z', plans: { a: { ...plan, ...review } } };
    const other = { ...entry('p'), updatedAt: '2026-12-09T10:00:00.000Z', plans: { a: plan, b: { ...plan, text: 'Wenn C, dann D.' } } };

    // The newer file does not know the review yet: it must survive.
    const [section] = await planImport({ stores: { profiles: [other] } }, memoryDb({ profiles: [reviewed] }));
    assert.deepEqual(section.items[0].record.plans, { a: { ...plan, ...review }, b: other.plans.b });
    assert.ok(section.items[0].detail.startsWith('ergänzt: Vorsätze') && section.items[0].checked, section.items[0].detail);
    // The other way round the review arrives.
    const [back] = await planImport({ stores: { profiles: [reviewed] } }, memoryDb({ profiles: [other] }));
    assert.deepEqual(back.items[0].record.plans, section.items[0].record.plans);
    const [again] = await planImport({ stores: { profiles: [other] } }, memoryDb({ profiles: [section.items[0].record] }));
    assert.equal(again.items.length, 0, 'zweiter Import ändert nichts');

    const read = await readBackupFile(new File([await backupToZip(await collectBackup(memoryDb({ profiles: [reviewed] })))], 'x.zip'));
    assert.deepEqual(read.stores.profiles, [reviewed], 'Sicherung enthält sie');
    const { plans, ...rest } = reviewed;
    assert.deepEqual(withoutPlans(reviewed), rest);
    // A file without plans takes nothing away.
    const [bare] = await planImport({ stores: { profiles: [withoutPlans(reviewed)] } }, memoryDb({ profiles: [reviewed] }));
    assert.equal(bare.items.length, 0);
  } },

  { name: 'Fortschritt: Prozent, offene Fragen, nächste offene', async run() {
    assert.deepEqual(progress({}), { total: 90, answered: 0, open: 90, percent: 0 });
    const all = answersFor(1);
    const last = QUESTIONS.at(-1).id;
    const { [last]: _, ...almost } = all;
    assert.deepEqual(progress(almost), { total: 90, answered: 89, open: 1, percent: 98 });
    assert.equal(progress(all).percent, 100);
    assert.equal(nextOpen({}).id, QUESTIONS[0].id);
    assert.equal(nextOpen(almost, QUESTIONS[5].id).id, last);
    assert.equal(nextOpen({ [last]: 1 }, last).id, QUESTIONS[0].id, 'springt zurück an den Anfang');
    assert.equal(nextOpen(all), null);
  } },

  { name: 'merge: Antworten werden je Frage zusammengeführt, nichts geht verloren', async run() {
    const local = [entry('a', { answers: { 1: 3, 2: 4 } })];
    const older = [entry('a', { answers: { 1: 5, 3: 0 }, updatedAt: '2025-01-01T00:00:00.000Z' })];
    const [change] = planStoreMerge(local, older, { keyPath: 'id' }).changes;
    assert.deepEqual(change.record.answers, { 1: 5, 2: 4, 3: 0 });
    assert.deepEqual(change.updated, ['answers']);
    assert.ok(change.localNewer);
    const onlyNew = planStoreMerge(local, [entry('a', { answers: { 3: 0 } })], { keyPath: 'id' }).changes[0];
    assert.deepEqual([onlyNew.filled, onlyNew.updated], [['answers'], []]);
    const subset = planStoreMerge(local, [entry('a', { answers: { 2: 4 } })], { keyPath: 'id' });
    assert.equal(subset.changes.length, 0);
  } },

  // ── Icons ────────────────────────────────────────────────────────────────
  { name: 'PNG-Encoder: gültiges RGB-PNG ohne Alpha', async run() {
    const png = await encodePng(16, 16, drawDefaultIcon(16));
    const info = pngInfo(png);
    assert.deepEqual([info.width, info.height, info.hasAlpha], [16, 16, false]);
  } },

  // ── Browser only ─────────────────────────────────────────────────────────
  { name: 'PNG-Encoder: Browser kann das Bild dekodieren', env: 'browser', async run() {
    const png = await encodePng(8, 8, drawDefaultIcon(8));
    const bitmap = await createImageBitmap(new Blob([png], { type: 'image/png' }));
    assert.deepEqual([bitmap.width, bitmap.height], [8, 8]);
  } },

  { name: 'IndexedDB: CRUD, Blobs, Änderungs-Events, Löschen', env: 'browser', async run() {
    const { createDb } = await import('../lib/db.js');
    const testDb = createDb({ name: `${BACKUP_FORMAT}-selftest` });
    await testDb.destroy().catch(() => {});
    const events = [];
    testDb.onChange(e => events.push(e.store));
    const blob = new Blob(['inhalt'], { type: 'text/plain' });
    await testDb.put('profiles', entry('a', { attachment: { name: 'x.txt', type: 'text/plain', size: 6, blob } }));
    await testDb.putMany('profiles', [entry('b'), entry('c')]);
    assert.equal(await testDb.count('profiles'), 3);
    const a = await testDb.get('profiles', 'a');
    assert.equal(await a.attachment.blob.text(), 'inhalt');
    await testDb.delete('profiles', 'b');
    assert.deepEqual((await testDb.getAll('profiles')).map(r => r.id).sort(), ['a', 'c']);
    assert.deepEqual(events, ['profiles', 'profiles', 'profiles']);
    await testDb.update('profiles', 'c', r => ({ ...r, note: 'geändert' }));
    assert.equal((await testDb.get('profiles', 'c')).note, 'geändert');
    await testDb.update('profiles', 'fehlt', r => r && { ...r, note: 'x' });
    assert.equal(await testDb.count('profiles'), 2, 'update legt nichts Neues an');

    // Full backup round trip against real IndexedDB.
    const zipBlob = await backupToZip(await collectBackup(testDb));
    await testDb.clear('profiles');
    const sections = await planImport(await readBackupFile(new File([zipBlob], 'b.zip')), testDb);
    await applyImport(sections, testDb);
    assert.equal(await (await testDb.get('profiles', 'a')).attachment.blob.text(), 'inhalt');

    await testDb.destroy();
  } },

  { name: 'localStorage: Präfix, Secrets nicht im Backup', env: 'browser', async run() {
    const { settings, getSecret, setSecret } = await import('../lib/settings.js');
    const before = getSecret('selftest');
    setSecret('selftest', 'sk-geheim');
    assert.equal(getSecret('selftest'), 'sk-geheim');
    assert.ok(settings.keys().includes('secret:selftest'));
    const json = await backupToJson(await collectBackup(memoryDb()));
    assert.ok(!(await json.text()).includes('sk-geheim'), 'Secret darf nicht im Export stehen');
    setSecret('selftest', before);
    assert.ok(!settings.keys().includes('secret:selftest'));
  } },

  { name: 'Service Worker: registriert, Version = manifest.json', env: 'browser', async run() {
    if (!('serviceWorker' in navigator)) throw new Error('Service Worker nicht unterstützt');
    const { registerServiceWorker, getVersion } = await import('../lib/update.js');
    const reg = await registerServiceWorker();
    assert.ok(reg, 'Registrierung');
    await navigator.serviceWorker.ready;
    const manifest = await (await fetch('../manifest.json', { cache: 'no-store' })).json();
    assert.equal(await getVersion(), manifest.version);
  } },
];

export async function runTests({ env = 'any', onResult = () => {} } = {}) {
  // The expected texts are German, whatever the browser is set to.
  const before = getLang();
  setLang('de', { persist: false });
  const results = [];
  for (const t of tests) {
    if (t.env === 'browser' && env !== 'browser') continue;
    const start = performance.now();
    try { await t.run(); results.push({ name: t.name, ok: true, ms: performance.now() - start }); }
    catch (err) { results.push({ name: t.name, ok: false, error: err?.message || String(err), ms: performance.now() - start }); }
    onResult(results.at(-1));
  }
  setLang(before, { persist: false });
  return results;
}
