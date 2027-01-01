# Architektur

## Diese App

| Datei | Aufgabe |
|---|---|
| `index.html`, `app.js` | Profile mit Fortschritt: anlegen, fortsetzen, speichern, umbenennen, duplizieren, löschen |
| `test.html`, `test.js` | sechs Seiten Aussagen, vier Seiten Vergleiche mit Nachfrage, Selbstabgleich, Fortschrittsleiste |
| `auswertung.html`, `auswertung.js` | Ergebnis mit Sicherheit und Hinweisen, Radar, Wertetabelle, Typbeschreibungen |
| `info.html`, `info.js` | Methode, Grenzen, Datenschutz, Lizenz, Herkunft jeder Aussage |
| `lib/items.js` | Aussagen und Vergleiche, Seitenaufteilung (reine Daten) |
| `lib/types.js` | Namen und Beschreibungen der Typen (reine Daten) |
| `lib/near-misses.js` | Links von den Typen zu Einträgen in [Near Misses](https://github.com/mkaul/near-misses) (reine Daten, es wird nichts geladen) |
| `lib/items.en.js`, `lib/types.en.js` | Englische Fassung der Testinhalte, unter denselben Ids |
| `lib/i18n.js` | Sprache Deutsch/Englisch, Umschalten ohne Neuladen |
| `lib/scoring.js` | Werte, Bootstrap, Kandidaten, Hinweise (rein, Node-getestet) |
| `lib/conditions.js` | „Kommt darauf an“: Bedingungen, Rollen, Regeln, Kurven daneben, nächster Schritt (rein, Node-getestet) |
| `lib/plans.js` | Eigene Vorsätze und Rückblicke: lesen, offen/erledigt, wann gefragt wird (rein, Node-getestet) |
| `lib/profiles.js` | Profil anlegen/ändern, „Stand speichern“, Datei zum Vergleich lesen |
| `lib/radar.js` | SVG-Radar im Enneagramm-Symbol, für Werte 0…100 oder für Unterschiede (`range`) |

Einziger gesicherter Store: `profiles` = `{ id, name, testVersion, answers, choice, roles, roleAnswers, conditions, plans, createdAt, updatedAt }`.
`answers` ordnet Ids Zahlen zu: `a5c` (Typ 5, dritte Aussage) 0…4, `w45` (links Typ 4, rechts Typ 5) 0…4, 2 = kommt darauf an.
Vergleiche heißen `w…`, sieben später neu geschriebene `x…`. Antworten zu Ids, die es nicht mehr gibt (`v…` aus 1.0.0,
`w34` und sechs weitere bis 2.0.0), bleiben gespeichert, werden aber nicht ausgewertet.
`choice` ist der im Selbstabgleich gewählte Typ, 0 für „keine davon“, `null` solange offen.
`roles` ordnet Rollen-Ids Namen zu, `roleAnswers` Schlüssel wie `<Rollen-Id>:w45` Zahlen 0…4. Beide sind flach, damit der
Import je Schlüssel zusammenführt und keine Rollenantwort verliert. In älteren Profilen fehlen sie.
`conditions` ordnet einem Vergleich `{ reason, then?, text?, tone? }` zu, z.B. `"w25": { "reason": "kraft", "then": 0 }`: Reichen Kraft
und Zeit, gilt links (0), sonst rechts. `then` ist 0 oder 4. `tone` (`good`, `neutral`, `bad`) gibt es nur bei eigenen Worten. Der Import übernimmt so einen Eintrag nur als Ganzes.
Diese Einträge zählen nur, solange der Vergleich selbst auf 2 steht. Rollenantworten ohne `reason` stammen aus Version 1.0.2.
`plans` ordnet Ids Vorsätzen zu: `{ type, text, createdAt, tried?, note?, reviewedAt? }`, `tried` ist `yes`, `partly` oder `no`. Der
Import führt diese Einträge Feld für Feld zusammen (`mergeEntries` in `STORES`), damit ein Rückblick nicht verloren geht, wenn
die Datei ihn noch nicht kennt. „Stand speichern“ fragt, ob Vorsätze in die Datei sollen. Zum Vergleich geöffnete Dateien zeigen keine.
Seiten stehen als `b=` in der URL: `1`…`10`, `selbst`.
Antworten werden mit `db.update()` (Lesen und Schreiben in einer Transaktion) geändert.

## Überblick

```
 ┌───────────── Gerät A ─────────────┐                  ┌───────────── Gerät B ─────────────┐
 │  index.html / settings.html       │                  │                                   │
 │   └ app.js ── lib/db.js ── IndexedDB (Daten, Blobs)  │                                   │
 │            └ lib/settings.js ── localStorage (Keys)  │                                   │
 │   ☰ lib/header-menu.js                               │                                   │
 │      ├ Export ─ lib/backup.js ─ lib/zip.js ─┐        │        ┌─ Import ─ Vorschau ─ Merge │
 │      └ Update ─ lib/update.js ─┐            │        │        │                           │
 │  sw.js  (Cache Storage)        │            ▼        │        │                           │
 └────────────────────────────────┼──── iCloud Drive / Dateien / AirDrop ───────────────────┘
                                  ▼
                       Webserver (nur für Updates)
```

## Zwei Sprachen

Es gibt kein Wörterbuch mit Schlüsseln. Jeder Text steht dort, wo er gebraucht wird, in beiden Sprachen, so kann keiner
fehlen:

- **JavaScript:** `t('Ja', 'Yes')`. Der Aufruf gehört in Funktionen oder Getter, nicht in Konstanten auf Modulebene,
  sonst bleibt die Sprache beim Umschalten stehen.
- **Testinhalte:** `lib/items.js` und `lib/types.js` liefern über Getter die aktuelle Sprache. Die Objekte deshalb nicht
  mit `{ ...q }` kopieren.
- **HTML:** Elemente mit `lang="de"` und `lang="en"`, das Stylesheet blendet die andere Sprache aus. Attribute
  über `data-en-alt`, `data-en-aria-label`, `data-en-placeholder`, `data-en-content`, der Seitentitel über `data-en`.
- **Ein kleines Inline-Skript** im Kopf jeder Seite setzt `<html lang>` vor dem ersten Bild.

Beim ersten Besuch folgt die Sprache dem Browser (Deutsch, sonst Englisch). Die Wahl am Schalter wird in localStorage
gemerkt und gilt auch in anderen offenen Tabs. Jede Seite baut ihren Inhalt über `onLangChange()` neu auf.
Gespeichert werden nur Ids und Zahlen, Antworten und Backups sind also sprachunabhängig. Der Name im
Web-App-Manifest bleibt deutsch.

## Service Worker (sw.js)

| Anfrage | Strategie |
|---|---|
| eigene Dateien (GET) | **cache-first** aus dem versionierten Cache `APP_ID-vX.Y.Z`. Fehlt etwas, wird es einmal geholt (Timeout 4 s) und gecacht. Navigation zu `./` → `index.html` |
| `CDN_ORIGINS` | cache-first im versionsunabhängigen Cache `APP_ID-cdn` (URLs exakt versionieren) |
| alles andere, nicht-GET | nicht abgefangen, geht direkt ans Netz |

**Update-Ablauf**

```
npm run bump  →  sw.js ändert sich (APP_VERSION)
Nutzer: ☰ → „Nach Update suchen“
  reg.update()  ──►  neuer SW installiert (Precache aller Dateien, cache: 'reload')
                ──►  wartet  (kein skipWaiting im install!)
  postMessage SKIP_WAITING ──► activate: alte APP_ID-v* Caches löschen, clients.claim()
  controllerchange ──► location.reload()  → neue Version
```

Findet der Browser ein Update selbst (er prüft `sw.js` bei Navigationen), wird es nur
installiert. Es wartet, bis der Button gedrückt oder die App vollständig geschlossen wird.
Das Menü zeigt dann „⬆️ Update installieren (bereit)".

## Daten

- `lib/config.js` → `STORES` beschreibt die Object Stores: `keyPath`, Indizes, ob gesichert wird,
  Bezeichnungen für die Vorschau. `lib/db.js` legt fehlende Stores und Indizes beim Upgrade selbst an.
- Jeder Schreibvorgang löst `db.onChange` aus, in diesem Tab und über `BroadcastChannel` in allen
  anderen Tabs. Listen rendern sich nach einem Import oder einer Änderung in einem anderen Fenster neu.
- `requestPersistence()` wird nach dem ersten Speichern aufgerufen.
- Secrets: `setSecret()`/`getSecret()` speichern in localStorage unter `APP_ID:secret:*`. Sie sind nie Teil eines Backups.

## Backup-Format

```jsonc
// data.json (im ZIP) bzw. die JSON-Exportdatei
{
  "format": "<APP_ID>-backup",      // Erkennung nach Inhalt, fremde Backups werden abgelehnt
  "schemaVersion": 5,               // neuer als die App → Ablehnung mit Update-Hinweis
  "app": "Ennea-Typen", "appVersion": "1.0.0", "exportedAt": "2026-10-12T09:30:00.000Z",
  "stores": {
    "profiles": [
      { "id": "…", "name": "…", "testVersion": 1, "answers": { "a5c": 4, "w45": 0 }, "choice": 5,
        "roles": { "r1…": "Beruf" }, "roleAnswers": { "r1…:w12": 4 },
        "conditions": { "w12": { "reason": "rolle" } },
        "plans": { "v1…": { "type": 5, "text": "Wenn …, dann …", "createdAt": "…" } }, "createdAt": "…", "updatedAt": "…" }
    ]
  }
}
```

Jeder `Blob` an beliebiger Stelle in einem Datensatz wird beim ZIP-Export eine eigene Datei unter
`blobs/`. Beim JSON-Export wird er als `{ "$blob": { "base64": … } }` eingebettet. Der Import baut
daraus wieder Blobs. Archive, die Finder neu gezippt hat (mit zusätzlicher Ordnerebene), funktionieren auch.

## Merge-Regeln (lib/merge.js)

| Situation | Ergebnis | in der Vorschau |
|---|---|---|
| Schlüssel lokal unbekannt | hinzufügen | `+` angehakt |
| Feld lokal leer, im Import gefüllt | ergänzen | `~ ergänzt: …` angehakt |
| Feld unterschiedlich | Importwert übernehmen | `~ geändert: …` angehakt |
| Feld ist ein Objekt (`answers`, `roles`, `roleAnswers`, `conditions`) | je Schlüssel zusammenführen, nur lokal Vorhandenes bleibt | wie oben |
| Feld steht in `mergeEntries` (`plans`) | auch innerhalb der Einträge je Feld zusammenführen | wie oben |
| … und lokales `updatedAt` neuer | Importwert übernehmen, falls angehakt | **nicht** angehakt |
| Feld im Import leer/fehlt | lokaler Wert bleibt | – |
| Datensatz fehlt im Import | lokaler Datensatz bleibt | – |

`updatedAt` wird beim Merge nicht verglichen, sondern auf den neueren der beiden Werte gesetzt.
Ein zweiter Import derselben Datei ergibt deshalb „keine Unterschiede".

## Erweitern

**Neuer Datentyp:** in `STORES` eintragen (mit `backup: true`, `title`, `label`, `fields`) und
`DB_VERSION` +1. Mehr ist für Speichern, Export, Import und Reset nicht nötig.

**Neue Seite:** HTML-Kopf von `settings.html` kopieren, Modul anlegen, beides in `PRECACHE_URLS`
und die Seite in `PAGES` eintragen.

**API-Aufruf (z.B. LLM):** Schlüssel in `SECRETS` deklarieren, mit `getSecret()` lesen und
`fetch(url, { signal: AbortSignal.timeout(60_000) })` aufrufen. Offline eine verständliche Meldung
zeigen statt „Failed to fetch".

**Externe Library (nur wenn nötig):** exakte Version in der URL, Host in `CDN_ORIGINS`,
`crossorigin="anonymous"`. Optional mit in `PRECACHE_URLS` aufnehmen, falls sie schon beim ersten Start offline da sein muss.

## Tests

| Befehl | Was |
|---|---|
| `npm test` | tests/suite.js in Node: ZIP (inkl. Fixture von macOS `zip`, Beschädigung), Merge, Backup-Rundreisen ZIP/JSON/Finder-Re-Zip, PNG, Regeln für die Typtexte (tests/text-rules.js) |
| `npm run test:browser` | Headless Chrome mit frischem Profil auf einer Kopie der App: Selbsttest (zusätzlich IndexedDB, localStorage, Service Worker), Seiten ohne Konsolenfehler, **alle neun Typen**: je Typ alle 90 Antworten und den Selbstabgleich anklicken, die Auswertung muss diesen Typ klar ergeben (einzeln: `node tools/test-browser.mjs types`), **E2E**: Test ausfüllen und auswerten → Server aus → App und Daten da → neue Version auf dem Server → wartet → Update-Button → neue Version, Daten erhalten, alter Cache weg |
| `/tests/` im Browser | Selbsttest auf dem Zielgerät, z.B. iPhone |
