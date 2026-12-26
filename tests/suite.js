// Test definitions shared by tests/run-node.mjs (env 'any' only) and the
// in-browser self-test tests/index.html (all tests).
// Add tests for your own app logic here — keep pure logic Node-testable.
import { crc32, zip, unzip, isZip, isJunkEntry } from '../lib/zip.js';
import { planStoreMerge, sameValue } from '../lib/merge.js';
import { collectBackup, backupToZip, backupToJson, readBackupFile, planImport, applyImport } from '../lib/backup.js';
import { BACKUP_FORMAT, STORES } from '../lib/config.js';
import { STATEMENTS, PAIRS, SHEETS, QUESTIONS } from '../lib/items.js';
import { TYPES } from '../lib/types.js';
import { TYPE_NUMBERS, score, certainty, candidates, answerHints, progress, nextOpen, cleanAnswers, cleanChoice } from '../lib/scoring.js';
import {
  rolesOf, roleKey, undecidedPairs, roleAnswersOf, answersInRole, roleProgress, openInRoles, roleShifts, sheetsFor, nextOpenInRoles, nextStep,
} from '../lib/roles.js';
import { encodePng, pngInfo, drawDefaultIcon } from '../tools/png.js';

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

// Undecided in every pair of type 8; clearly type 8 at work, never at home.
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

export const tests = [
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
    assert.ok(PAIRS.every(q => q.situation && q.left.text && q.right.text && q.id === `w${q.left.type}${q.right.type}`), 'vollständig, Id passt zu den Typen');
  } },

  { name: 'Seiten: 6 + 4 + Rollen + Selbstabgleich, je Aussagenseite jeder Typ einmal, Ids eindeutig', async run() {
    assert.deepEqual(SHEETS.map(s => s.part), [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 4]);
    assert.deepEqual(SHEETS.flatMap(s => s.questions.map(q => q.id)), QUESTIONS.map(q => q.id));
    for (const s of SHEETS.filter(e => e.part === 1)) {
      assert.deepEqual(s.questions.map(q => q.type).sort(), TYPE_NUMBERS, `Seite ${s.page}:`);
      assert.ok(s.questions.some(q => q.reversed), `Seite ${s.page}: enthält eine umgekehrte Aussage`);
    }
    assert.equal(new Set(QUESTIONS.map(q => q.id)).size, 90);
    // Saved profiles refer to these ids. A change here breaks old files.
    assert.deepEqual([STATEMENTS[0].id, STATEMENTS[53].id, PAIRS[0].id, PAIRS[35].id], ['a1b', 'a7a', 'w45', 'w15']);
  } },

  { name: 'Typtexte: vollständig, Texte im Selbstabgleich verraten weder Nummer noch Namen', async run() {
    assert.equal(TYPES.length, 9);
    for (const [i, t] of TYPES.entries()) {
      for (const field of ['name', 'motive', 'strengths', 'pressure', 'question', 'contrast', 'fixation', 'block']) assert.ok(t[field], `Typ ${i + 1}: ${field}`);
      assert.equal(t.portrait.length, 2);
      assert.ok(/^Du glaubst insgeheim, .+\. Also .+\.$/.test(t.fixation), `Typ ${i + 1}: Aufbau der Fixierung`);
      const portrait = [...t.portrait, t.fixation, t.block].join(' ');
      assert.ok(!/\bTyp\b|\d/.test(portrait), `Typ ${i + 1}: Nummer im Porträt`);
      assert.ok(!portrait.toLowerCase().includes(t.name.toLowerCase()), `Typ ${i + 1}: Name im Porträt`);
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
    assert.deepEqual(score({ w12: 2 }).slice(0, 2).map(e => e.pairs), [50, 50], 'unentschieden zählt für beide gleich');
    assert.deepEqual(cleanAnswers({ v12: 3 }), {}, 'Antworten auf die Paare aus Version 1.0.0 zählen nicht mehr');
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
    assert.deepEqual(undecided(12), ['undecided'], 'ab einem Drittel unentschieden');
    assert.deepEqual(undecided(11), ['side'], 'unentschieden zählt zu keiner Seite');
    const flipped = answersFor(3);
    for (const q of PAIRS) flipped[q.id] = 4 - flipped[q.id];
    assert.deepEqual(answerHints(flipped), ['parts']);
  } },

  { name: 'Rollen: nur unentschiedene Vergleiche, eigene Werte je Rolle', async run() {
    const p = profileWithRoles();
    assert.equal(undecidedPairs(p.answers).length, 8);
    assert.deepEqual(rolesOf(p), [{ id: 'job', name: 'Beruf' }, { id: 'home', name: 'Familie' }]);
    const pairsOf8 = id => score(id ? answersInRole(p, id) : p.answers)[7].pairs;
    assert.deepEqual([pairsOf8(), pairsOf8('job'), pairsOf8('home')], [50, 100, 0]);
    assert.deepEqual(score(answersInRole(p, 'job')).map(e => e.statements), score(p.answers).map(e => e.statements), 'Aussagen gelten für alle Rollen');
    assert.deepEqual(roleShifts(p, 'job')[0], { type: 8, diff: 25 });
    assert.deepEqual(roleShifts(p, 'home')[0], { type: 8, diff: -25 });
    assert.deepEqual(answersInRole(p, 'fremd'), p.answers, 'ohne Rollenantworten wie allgemein');
    assert.deepEqual(roleShifts(p, 'fremd'), []);

    // Decided in general later on: the role's answer no longer counts.
    const [first] = undecidedPairs(p.answers);
    const decided = { ...p, answers: { ...p.answers, [first.id]: 1 } };
    assert.equal(roleAnswersOf(decided, 'job')[first.id], undefined);
    assert.equal(answersInRole(decided, 'job')[first.id], 1);

    const broken = { ...p, roles: { a: 5, b: ' ', c: ' Chor ' }, roleAnswers: { [roleKey('c', first.id)]: 9 } };
    assert.deepEqual(rolesOf(broken), [{ id: 'c', name: 'Chor' }]);
    assert.deepEqual(roleAnswersOf(broken, 'c'), {}, 'ungültige Werte zählen nicht');
    assert.deepEqual([rolesOf({}), rolesOf(undefined), openInRoles({ answers: {} })], [[], [], 0]);
  } },

  { name: 'Rollen: Seitenfolge, offene Antworten und nächster Schritt', async run() {
    const p = profileWithRoles();
    const keys = profile => sheetsFor(profile).map(s => s.key);
    assert.deepEqual(keys(p).slice(10), ['rollen', 'rolle-job-1', 'rolle-home-1', 'selbst']);
    assert.deepEqual(keys({ ...p, answers: {} }).slice(10), ['rollen', 'selbst'], 'erst nach allen Fragen');
    const many = { ...p, answers: { ...p.answers, ...Object.fromEntries(PAIRS.slice(0, 20).map(q => [q.id, 2])) } };
    assert.equal(sheetsFor(many).filter(s => s.role?.id === 'job').length, Math.ceil(undecidedPairs(many.answers).length / 9));

    assert.deepEqual(roleProgress(p, 'job'), { total: 8, answered: 8, open: 0 });
    assert.equal(nextOpenInRoles(p), null);
    const last = undecidedPairs(p.answers).at(-1).id;
    const { [roleKey('job', last)]: _, ...rest } = p.roleAnswers;
    const partly = { ...p, roleAnswers: rest };
    assert.equal(openInRoles(partly), 1);
    assert.deepEqual([nextOpenInRoles(partly).key, nextOpenInRoles(partly).sheet.key], [roleKey('job', last), 'rolle-job-1']);
    assert.equal(nextOpenInRoles(partly, roleKey('home', last)).key, roleKey('job', last), 'springt zurück an den Anfang');

    assert.equal(nextStep({ answers: {} }), 'questions');
    assert.equal(nextStep({ ...p, roles: {} }), 'roles');
    assert.equal(nextStep({ ...p, roles: {}, choice: 0 }), 'done', 'Rollen sind freiwillig');
    assert.equal(nextStep(partly), 'role-questions');
    assert.equal(nextStep(p), 'self-check');
    assert.equal(nextStep({ ...p, choice: 5 }), 'done');
    assert.equal(nextStep({ answers: answersFor(5), choice: null }), 'self-check', 'nichts unentschieden');
  } },

  { name: 'Rollen: Export, Import und ältere Sicherungen', async run() {
    const p = { ...entry('p'), ...profileWithRoles() };
    const read = await readBackupFile(new File([await backupToZip(await collectBackup(memoryDb({ profiles: [p] })))], 'x.zip'));
    assert.deepEqual(read.stores.profiles, [p]);
    // Two devices, each with a role of its own: both survive.
    const other = { ...p, roles: { club: 'Verein' }, roleAnswers: { [roleKey('club', 'w78')]: 3 } };
    const [{ record }] = planStoreMerge([p], [other], { keyPath: 'id' }).changes;
    assert.deepEqual(Object.keys(record.roles), ['job', 'home', 'club']);
    assert.equal(Object.keys(record.roleAnswers).length, 17);
    // Schema 1 knew no roles.
    const old = await readBackupFile(new File([JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: 1, stores: { profiles: [entry('a', { answers: { a1a: 4 } })] } })], 'x.json'));
    assert.deepEqual([old.stores.profiles[0].answers, rolesOf(old.stores.profiles[0])], [{ a1a: 4 }, []]);
    assert.equal(planStoreMerge([p], [entry('p')], { keyPath: 'id' }).changes.every(c => c.record.roles.job === 'Beruf'), true);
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
  const results = [];
  for (const t of tests) {
    if (t.env === 'browser' && env !== 'browser') continue;
    const start = performance.now();
    try { await t.run(); results.push({ name: t.name, ok: true, ms: performance.now() - start }); }
    catch (err) { results.push({ name: t.name, ok: false, error: err?.message || String(err), ms: performance.now() - start }); }
    onResult(results.at(-1));
  }
  return results;
}
