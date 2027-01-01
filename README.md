# Enneagramm-Typen · Ennea Types

**English:** A free Enneagram self-test as an offline web app, in German and English (switch **DE/EN** in the header).
54 statements, 36 comparisons and a self-check lead to a profile with the fixation and blockage behind each type. When
an answer is “it depends”, the app asks on what, and turns this into if-then rules and extra curves in a radar chart, also
per role. Several people or runs can be overlaid, and the app says honestly how unambiguous a result is. No server, no
tracking, no dependencies, no build: answers stay in your browser. Code: MIT. Test content: CC0.

> **Not scientifically validated.** The test is meant for self-reflection. It is no diagnosis and not suitable for
> personnel selection. The English version is a translation; whether both languages measure alike has not been studied.

Run it locally with `npm run serve` (Node ≥ 22), then open http://127.0.0.1:8001. The documentation below is in German.

---

Ein freier Enneagramm-Selbsttest als Offline-App: 54 Aussagen, 36 Vergleiche und ein Selbstabgleich, dazu Profil,
Vergleich mehrerer Personen mittels Spinnenetzdiagramm (Radar-Chart) und eine ehrliche Angabe, wie eindeutig das Ergebnis ist.

> **Nicht wissenschaftlich überprüft.** Der Test dient der Selbstreflexion. Er stellt keine Diagnose und ist für
> Personalauswahl ungeeignet.

## Related GitHub Repos: Web Apps mit Bezug zum Thema siehe 
- [Enneagram-Explorer](https://ptandler.github.io/enneagram-explorer)
- [Personality Co: Free, high-quality personality tests and resources](https://personality-co.github.io/tests/)
- [Awesome Personality Tests](https://github.com/thewellfrog/awesome-personality-tests)

## Starten

```bash
npm run serve      # dann http://127.0.0.1:8001 öffnen (braucht Node ≥ 22)
```

Nach dem ersten Öffnen läuft die App ohne Netz. Die Daten hängen an der Adresse, also immer dieselbe verwenden.
`index.html` per Doppelklick zu öffnen funktioniert nicht.

## Was den Test auszeichnet

- **Deutsch und Englisch:** Der Schalter DE/EN in der Kopfzeile wechselt jederzeit, ohne Neuladen. Antworten gelten in
  beiden Sprachen. Eigene Eingaben (Profilnamen, Rollen, eigene Bedingungen) werden nicht übersetzt.
- **Gleicher Aufbau für alle Typen:** Wer gern zustimmt oder oft die Mitte wählt, landet dadurch nicht bei einem
  bestimmten Typ. Ein Test prüft das bei jeder Änderung.
- **Vergleiche gegen Wunschantworten:** Jeder Typ trifft einmal auf jeden anderen: eine Situation, zwei ähnlich
  annehmbare Reaktionen.
- **Fixierungen und Blockaden:** Zu jedem Typ steht, woran er festhält und was dadurch zu kurz kommt.
- **Erkennen und ausprobieren:** Drei Anzeichen für den Alltag, eine Richtung und ein kleiner Wenn-dann-Versuch zum
  selbst gewählten Typ. Den Versuch kannst du als eigenen Vorsatz speichern und später festhalten, was daraus wurde.
- **Kommt darauf an:** Die App fragt sofort nach, wovon es abhängt, und macht daraus Wenn-dann-Regeln und eigene Kurven im
  Radar, auch je Rolle. Bei Aussagen auf „teils, teils“ geht das freiwillig.
- **Sichtbare Unsicherheit:** Liegen mehrere Typen gleichauf, nennt die App alle.
- **Eigene Entscheidung:** Im Selbstabgleich wählst du ohne Nummern und Punktzahlen die passende Beschreibung.
- **Keine Daten nach außen:** Antworten bleiben im Browser. Speichern und Vergleichen geht über Dateien.

Methode und Grenzen: [docs/KONZEPT.md](docs/KONZEPT.md) · Aufbau: [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md)

## Auf GitHub Pages veröffentlichen

1. `npm run check`, `npm test` und `npm run test:browser` müssen fehlerfrei laufen.
2. Repository `ennea-typen` anlegen und den Ordnerinhalt hochladen (`.nojekyll` gehört dazu).
3. Settings → Pages → „Deploy from a branch“, Branch `main`, Ordner `/ (root)`.
4. Die App liegt dann unter `https://<name>.github.io/ennea-typen/`. Alle Pfade sind relativ.

Vor jeder weiteren Version `npm run bump`, sonst sehen installierte Apps kein Update.

Git speichert Name und E-Mail-Adresse in jedem Commit, und beides ist im öffentlichen Repository sichtbar. Wer das nicht
möchte, stellt vor dem ersten Commit in GitHub die „noreply“-Adresse ein und trägt sie in `git config` ein. Ob ein
Impressum nötig ist, hängt vom Auftritt ab und sollte vorher geklärt werden, besonders bei Werbung, Spenden oder
beruflichem Bezug.

## Entwickeln

```bash
npm test               # Logik-Tests in Node
npm run test:browser   # Selbsttest, Ablauf, Offline und Update in Headless Chrome
npm run check          # Version, Precache-Liste, Icons konsistent?
npm run check:links    # Stimmen die Links zu Near Misses noch? (braucht Netz oder einen lokalen Klon)
npm run bump           # neue Version
```

Keine Abhängigkeiten, kein Build.

## Lizenz

Code: [MIT](LICENSE). Aussagen, Typtexte und Bilder: [CC0 1.0](LICENSE-CONTENT). 34 Aussagen beruhen auf gemeinfreien
Items des [International Personality Item Pool](https://ipip.ori.org/). Die Nummer steht jeweils in `lib/items.js` und
in der App unter „Über den Test“. Die englische Fassung dieser Aussagen folgt dem Wortlaut der Items.
