// The test content (pure data). Released under CC0, see LICENSE-CONTENT.
//
// Part 1, STATEMENTS: six per type, four agreeing and two reversed, each
// counting for exactly one type. Identical structure for all types, so the
// way somebody ticks boxes (always "yes", always the middle) can't favour a
// type — tests/suite.js checks this.
//
// Part 2, PAIRS: a round robin. Every type meets every other type once, and
// both sides answer the same situation in an equally acceptable way, so that
// there is something to decide and the flattering answer is not obvious.
//
// `ipip` is the number of the public domain item from the International
// Personality Item Pool (https://ipip.ori.org) that a statement translates or
// adapts. Without it, the statement was written for this test.
//
// Ids are stored in saved profiles: never reuse an id for another meaning.
// Changing what a statement asks → new id, or raise TEST_VERSION.

export const TEST_VERSION = 1;

export const AGREE_LABELS = [
  'trifft gar nicht zu',
  'trifft eher nicht zu',
  'teils, teils',
  'trifft eher zu',
  'trifft genau zu',
];

export const PAIR_LABELS = ['klar der erste', 'eher der erste', 'unentschieden', 'eher der zweite', 'klar der zweite'];

// Per type: a–d agree, e–f reversed.
const S = {
  1: [
    ['Ich höre erst auf, wenn eine Sache wirklich fehlerfrei ist.', 'H286'],
    ['Mir fällt sofort auf, wenn etwas nicht stimmt.', 'H1291'],
    ['Eine innere Stimme prüft genau, ob ich alles richtig mache.'],
    ['An meine Grundsätze halte ich mich auch dann, wenn niemand zuschaut.'],
    ['Kleine Fehler lasse ich ohne Weiteres stehen.'],
    ['Regeln sind mir ziemlich gleichgültig.', 'H575'],
  ],
  2: [
    ['Ich spüre früh, was andere brauchen.', 'E124'],
    ['Es ist mir wichtig, für andere unentbehrlich zu sein.'],
    ['Um Hilfe zu bitten fällt mir schwerer, als Hilfe zu geben.'],
    ['Es kränkt mich, wenn mein Einsatz für andere nicht bemerkt wird.'],
    ['Ich kümmere mich zuerst um meine eigenen Bedürfnisse.', 'H701'],
    ['Ob andere mich brauchen, beschäftigt mich kaum.'],
  ],
  3: [
    ['Ich gehe geradewegs auf meine Ziele zu.', 'H365'],
    ['Ich werde unruhig, wenn ich nichts zustande bringe.', 'V56'],
    ['Ich achte sehr darauf, welches Bild andere von mir haben.', 'S33'],
    ['Ohne sichtbare Erfolge fühle ich mich weniger wert.'],
    ['Ich mag es nicht, mich mit anderen zu messen.', 'X108'],
    ['Ob ich einen guten Eindruck mache, kümmert mich wenig.', 'P397'],
  ],
  4: [
    ['Ich erlebe meine Gefühle sehr intensiv.', 'X92'],
    ['Ich möchte anders sein als die anderen.', 'H510'],
    ['Ich sehne mich nach etwas, das in meinem Leben fehlt.'],
    ['Auch Trauriges und Schweres zieht mich an, weil es echt ist.'],
    ['Ich bin stolz darauf, ein ganz normaler Mensch zu sein.', 'V179'],
    ['Nach einer tieferen Bedeutung suche ich selten.', 'E77'],
  ],
  5: [
    ['Ich will eine Sache verstanden haben, bevor ich mich auf sie einlasse.', 'H1209'],
    ['Was ich denke, behalte ich für mich.', 'H588'],
    ['Ich teile mir meine Kraft genau ein, damit niemand zu viel von mir verlangt.'],
    ['Ich halte andere Menschen eher auf Abstand.', 'H704'],
    ['Ich erzähle anderen leicht sehr Persönliches von mir.', 'V131'],
    ['Ich lege gern einfach los, auch wenn ich wenig über eine Sache weiß.'],
  ],
  6: [
    ['Ich rechne vorsichtshalber mit dem Schlimmsten.', 'V36'],
    ['Ich bin gern gut vorbereitet.', 'H1191'],
    ['Mein Vertrauen muss man sich erst verdienen.', 'E148'],
    ['Ich brauche die Bestätigung, dass ich richtig liege.', 'H980'],
    ['Ich gehe gern Risiken ein.', 'V277'],
    ['Über mögliche Gefahren denke ich kaum nach.'],
  ],
  7: [
    ['Ich bin voller Vorfreude auf das, was als Nächstes kommt.', 'H36'],
    ['Mir wird schnell langweilig.', 'H1188'],
    ['Ich lege mich ungern fest, weil mir sonst etwas entgehen könnte.'],
    ['Wenn mich etwas bedrückt, denke ich schnell an etwas Schönes.'],
    ['Ich mag es, wenn ein Tag wie der andere verläuft.', 'X204'],
    ['Ich bleibe an einer Sache dran, auch wenn sie ihren Reiz verloren hat.'],
  ],
  8: [
    ['Ich übernehme ganz von selbst die Führung.', 'E1'],
    ['Ich lasse mich von niemandem beherrschen.', 'Q249'],
    ['Ich vermeide es, andere auf meine Schwächen aufmerksam zu machen.', 'P480'],
    ['Ich sage unverblümt meine Meinung, auch wenn es dann kracht.'],
    ['Ich gebe schnell nach, wenn jemand Druck macht.', 'H1026'],
    ['Ich lasse lieber andere entscheiden.', 'H964'],
  ],
  9: [
    ['Ich bemühe mich, Streit gar nicht erst entstehen zu lassen.', 'H131'],
    ['Entscheidungen schiebe ich vor mir her.', 'H1180'],
    ['Um des Friedens willen mache ich mit, obwohl ich etwas anderes möchte.'],
    ['Was ich selbst will, merke ich erst spät.'],
    ['Ich weiß, was ich will.', 'H328'],
    ['Eine heftige Auseinandersetzung bringt mich nicht aus der Ruhe.'],
  ],
};

// One situation, two ways of dealing with it: [types left and right, situation,
// left, right]. The two reactions should exclude each other in that moment and
// sound equally acceptable. Written in the order of the questionnaire; every
// type stands four times on the left and four times on the right.
const DUELS = [
  ['45', 'Ein freier Abend liegt vor mir.',
    'Ich gehe dem nach, was mich gerade bewegt.',
    'Ich vertiefe mich in ein Thema, das ich verstehen will.'],
  ['89', 'Andere haben etwas geplant, das mir nicht passt.',
    'Ich sage sofort, dass ich es anders will.',
    'Ich mache mit, damit es keinen Ärger gibt.'],
  ['34', 'Ich zeige anderen etwas, das ich gemacht habe.',
    'Ich möchte, dass es als Erfolg anerkannt wird.',
    'Ich möchte, dass man mich darin erkennt.'],
  ['78', 'Eine Vorschrift engt mich ein.',
    'Ich suche mir einen Weg daran vorbei.',
    'Ich gehe offen dagegen an.'],
  ['23', 'Ich blicke zufrieden auf den Tag zurück.',
    'Ich war für jemanden da.',
    'Ich habe viel geschafft.'],
  ['67', 'Eine Reise steht bevor.',
    'Ich plane genau, damit nichts schiefgeht.',
    'Ich lasse vieles offen, damit Platz für Überraschungen bleibt.'],
  ['12', 'Jemandem, der mir nahesteht, unterläuft ein Fehler.',
    'Ich spreche den Fehler an, damit es richtig wird.',
    'Ich kümmere mich zuerst darum, wie es der Person geht.'],
  ['56', 'Ich stehe vor einem schwierigen Problem.',
    'Ich ziehe mich zurück und denke es allein durch.',
    'Ich berate mich mit Menschen, denen ich vertraue.'],
  ['91', 'In einer Gruppe hält sich jemand nicht an die Regeln.',
    'Ich sehe darüber hinweg, damit die Stimmung gut bleibt.',
    'Es lässt mir keine Ruhe, bis es in Ordnung gebracht ist.'],
  ['82', 'Jemand, den ich mag, wird schlecht behandelt.',
    'Ich stelle mich davor und nehme es mit den anderen auf.',
    'Ich bin da, höre zu und tröste.'],
  ['14', 'Eine eigene Arbeit ist fast fertig.',
    'Ich prüfe, ob noch Fehler darin sind.',
    'Ich prüfe, ob sie wirklich ausdrückt, was ich empfinde.'],
  ['36', 'Eine Entscheidung steht an.',
    'Ich entscheide zügig und bessere unterwegs nach.',
    'Ich prüfe erst, was schiefgehen könnte.'],
  ['58', 'Jemand verlangt mehr von mir, als ich geben will.',
    'Ich ziehe mich zurück und mache mich rar.',
    'Ich halte dagegen und setze eine klare Grenze.'],
  ['71', 'Einer Aufgabe fehlt nur noch der Feinschliff.',
    'Mich zieht es schon zur nächsten.',
    'Ich bleibe dran, bis alles stimmt.'],
  ['93', 'Ein freier Tag beginnt.',
    'Ich lasse ihn ruhig auf mich zukommen.',
    'Ich nehme mir etwas vor, das ich schaffen will.'],
  ['25', 'In einer vollen Woche bittet mich jemand um Hilfe.',
    'Ich sage zu und stecke selbst zurück.',
    'Ich sage ab und schütze meine Zeit.'],
  ['47', 'Etwas macht mich traurig.',
    'Ich lasse das Gefühl zu und spüre ihm nach.',
    'Ich unternehme etwas, das mich aufheitert.'],
  ['69', 'Eine unangenehme Aufgabe wartet auf mich.',
    'Ich male mir aus, was dabei schiefgehen könnte.',
    'Ich beschäftige mich erst einmal mit etwas anderem.'],
  ['24', 'Eine enge Freundschaft bedeutet mir viel.',
    'Vor allem möchte ich darin gebraucht werden.',
    'Vor allem möchte ich darin in meiner Tiefe verstanden werden.'],
  ['92', 'Zwei Menschen, die ich mag, haben sich gestritten.',
    'Ich halte mich neutral und lasse beiden ihre Sicht.',
    'Ich gehe auf beide zu und kümmere mich um sie.'],
  ['79', 'Seit Wochen läuft jeder Tag gleich ab.',
    'Ich brauche dringend etwas Neues.',
    'Ich fühle mich wohl in diesem ruhigen Trott.'],
  ['57', 'Ein neues Thema weckt mein Interesse.',
    'Ich arbeite mich gründlich ein und bleibe lange dabei.',
    'Ich probiere es aus und bin bald beim nächsten.'],
  ['35', 'Ich soll etwas tun, das ich noch nie gemacht habe.',
    'Ich lege los und zeige, dass ich es kann.',
    'Ich beobachte erst und mache mich kundig.'],
  ['13', 'Die Zeit für eine Aufgabe wird knapp.',
    'Ich arbeite sorgfältig weiter, auch wenn es länger dauert.',
    'Ich konzentriere mich auf das, was beim Ergebnis am meisten zählt.'],
  ['81', 'Ich ärgere mich über jemanden.',
    'Ich sage es geradeheraus.',
    'Ich beherrsche mich und prüfe, ob mein Ärger berechtigt ist.'],
  ['68', 'Jemand gibt mir eine Anweisung, die mir nicht einleuchtet.',
    'Ich frage nach, um sicherzugehen.',
    'Ich mache es so, wie ich es für richtig halte.'],
  ['46', 'Ich komme neu in eine Gruppe.',
    'Ich möchte als eigener Mensch erkannt werden.',
    'Ich möchte wissen, auf wen ich mich verlassen kann.'],
  ['61', 'Ich halte mich an eine Abmachung, obwohl sie mir lästig ist.',
    'Mir geht es darum, dass sich alle aufeinander verlassen können.',
    'Mir geht es darum, dass ich mir nichts vorzuwerfen habe.'],
  ['26', 'Jemand, der mir wichtig ist, meldet sich lange nicht.',
    'Ich melde mich und frage, ob ich etwas tun kann.',
    'Ich frage mich, ob etwas nicht stimmt.'],
  ['72', 'Am selben Abend könnte ich an zwei Orten sein.',
    'Ich gehe dorthin, wo ich mehr erlebe.',
    'Ich gehe dorthin, wo ich mehr gebraucht werde.'],
  ['37', 'Ein langes Vorhaben hat seinen Reiz verloren.',
    'Ich ziehe es durch, weil ich das Ziel erreichen will.',
    'Ich wende mich etwas zu, das mir mehr Freude macht.'],
  ['83', 'Ein Vorhaben stockt, weil andere nicht mitziehen.',
    'Ich mache Druck, bis es weitergeht.',
    'Ich stelle mich auf die anderen ein, um doch zum Erfolg zu kommen.'],
  ['48', 'Eine Bemerkung trifft mich.',
    'Sie geht mir lange nach, und ich ziehe mich verletzt zurück.',
    'Ich gebe sofort Kontra und lasse mir nichts anmerken.'],
  ['94', 'Jemand fragt mich, was gerade in mir vorgeht.',
    'Ich merke, dass ich es selbst nicht genau weiß.',
    'Ich könnte lange davon erzählen.'],
  ['59', 'In einer Runde wird heftig gestritten.',
    'Ich halte mich heraus und beobachte.',
    'Ich versuche, die Wogen zu glätten.'],
  ['15', 'In einem Gespräch behauptet jemand etwas Falsches.',
    'Ich stelle es richtig.',
    'Ich denke mir meinen Teil.'],
];

const TYPE_COUNT = 9;
const wrap = n => ((n % TYPE_COUNT) + TYPE_COUNT) % TYPE_COUNT;

// Each step is coprime to 9, so every row is a different order of all types.
const typeOrder = (step, start) => Array.from({ length: TYPE_COUNT }, (_, k) => wrap(start + k * step) + 1);

const LETTERS = 'abcdef';
// Reversed statements in third and last place, so they spread over the pages.
const SLOTS = [0, 1, 4, 2, 3, 5];

function buildStatements() {
  const steps = [2, 5, 7, 4, 2, 5];
  const pages = steps.map((step, p) => typeOrder(step, p * 4).map(type => {
    const slot = SLOTS[(p + type) % 6];
    const [text, ipip] = S[type][slot];
    return { id: `a${type}${LETTERS[slot]}`, type, reversed: slot >= 4, text, ipip: ipip ?? null };
  }));
  return pages.flat().map((q, i) => ({ ...q, nr: i + 1 }));
}

// Ids start with "w". The pairs of version 1.0.0 were called "v…", had other
// sentences and only four answers, so their answers must not be counted here.
function buildPairs() {
  return DUELS.map(([types, situation, left, right], i) => ({
    id: `w${types}`,
    situation,
    left: { type: Number(types[0]), text: left },
    right: { type: Number(types[1]), text: right },
    nr: i + 1,
  }));
}

export const STATEMENTS = buildStatements();
export const PAIRS = buildPairs();

export const chunk = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

// Pages of the questionnaire in order. `key` is used in the URL. The pages for
// each role depend on the answers, see sheetsFor() in lib/roles.js.
export const SHEETS = [
  ...chunk(STATEMENTS, 9).map((questions, i, all) => ({ part: 1, page: i + 1, pages: all.length, questions })),
  ...chunk(PAIRS, 9).map((questions, i, all) => ({ part: 2, page: i + 1, pages: all.length, questions })),
].map((s, i) => ({ ...s, key: String(i + 1) })).concat([
  { part: 3, key: 'rollen', page: 1, pages: 1, questions: [] },
  { part: 4, key: 'selbst', page: 1, pages: 1, questions: [] },
]);

export const PARTS = [
  { nr: 1, title: 'Aussagen', questions: STATEMENTS },
  { nr: 2, title: 'Vergleiche', questions: PAIRS },
  { nr: 3, title: 'Rollen', questions: [] },
  { nr: 4, title: 'Selbstabgleich', questions: [] },
];

export const QUESTIONS = [...STATEMENTS, ...PAIRS];
