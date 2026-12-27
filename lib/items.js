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
//
// Every text here has its English version in lib/items.en.js. `text` and
// `situation` are getters that follow the language switch: don't spread the
// objects, that would freeze the language.
import { t } from './i18n.js';
import { STATEMENTS_EN, PAIRS_EN } from './items.en.js';

export const TEST_VERSION = 1;

export const agreeLabels = () => t(
  ['trifft gar nicht zu', 'trifft eher nicht zu', 'teils, teils', 'trifft eher zu', 'trifft genau zu'],
  ['not at all true', 'rather not true', 'partly', 'rather true', 'very true'],
);

export const pairLabels = () => t(
  ['klar der erste', 'eher der erste', 'kommt darauf an', 'eher der zweite', 'klar der zweite'],
  ['clearly the first', 'rather the first', 'it depends', 'rather the second', 'clearly the second'],
);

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

// One situation, two ways of dealing with it, and what the choice may depend on:
// [id, situation, left, right, { type: condition }]. The digits of the id are
// the types left and right. Written in the order of the questionnaire; every
// type stands four times on the left and four times on the right.
//
// The situation has to be one where somebody still can act or react, and the
// two reactions should exclude each other in that moment and sound equally
// acceptable. "What matters to you?" or looking back does not work: asking what
// that depends on leads nowhere.
//
// Conditions complete "Es kommt darauf an, ob …" as well as "Wenn …, dann …".
// "Met" always means the favourable case ("noch Kraft habe", not "erschöpft
// bin"), because the evaluation puts all met conditions into one curve.
// Four per situation, only ones that make sense there. Every type is offered 16
// times in all, so that none is favoured (tests/suite.js checks this).
const DUELS = [
  ['w45', 'Ein freier Abend liegt vor mir.',
    'Ich gehe dem nach, was mich gerade bewegt.',
    'Ich vertiefe mich in ein Thema, das ich verstehen will.',
    { 4: 'mich gerade etwas stark beschäftigt', 5: 'ich noch Kraft zum Nachdenken habe', 7: 'ich Lust auf etwas Neues habe', 9: 'der Tag bis dahin ruhig war' }],
  ['w89', 'Andere haben etwas geplant, das mir nicht passt.',
    'Ich sage sofort, dass ich es anders will.',
    'Ich mache mit, damit es keinen Ärger gibt.',
    { 2: 'mir die anderen am Herzen liegen', 4: 'es mir wirklich wichtig ist', 8: 'ich noch mitentscheiden kann', 9: 'es trotzdem friedlich bleibt' }],
  ['x34', 'Ich soll etwas Eigenes vorstellen.',
    'Ich richte es darauf aus, dass es gut ankommt.',
    'Ich zeige es so, wie es mir entspricht, auch wenn es aneckt.',
    { 2: 'mir die Leute nahestehen', 3: 'ich mit Zustimmung rechnen kann', 6: 'ich den Leuten vertrauen kann', 8: 'ich selbst bestimme, was ich zeige' }],
  ['w78', 'Eine Vorschrift engt mich ein.',
    'Ich suche mir einen Weg daran vorbei.',
    'Ich gehe offen dagegen an.',
    { 1: 'die Vorschrift gerecht ist', 3: 'offener Widerspruch Erfolg verspricht', 5: 'ich Kraft für die Auseinandersetzung habe', 6: 'andere hinter mir stehen' }],
  ['x23', 'Nach einem vollen Tag bleibt mir noch eine Stunde.',
    'Ich nehme sie mir für jemanden, der mich braucht.',
    'Ich nutze sie für etwas, das mich voranbringt.',
    { 2: 'mir die Person am Herzen liegt', 3: 'ich in der Stunde wirklich etwas schaffe', 5: 'ich noch Kraft habe', 7: 'ich Lust auf Gesellschaft habe' }],
  ['w67', 'Eine Reise steht bevor.',
    'Ich plane genau, damit nichts schiefgeht.',
    'Ich lasse vieles offen, damit Platz für Überraschungen bleibt.',
    { 5: 'ich Zeit zum Planen habe', 6: 'ich mich auf die Mitreisenden verlassen kann', 7: 'ich Lust auf ein Abenteuer habe', 8: 'ich allein bestimme, wohin es geht' }],
  ['w12', 'Jemandem, der mir nahesteht, unterläuft ein Fehler.',
    'Ich spreche den Fehler an, damit es richtig wird.',
    'Ich kümmere mich zuerst darum, wie es der Person geht.',
    { 1: 'der Fehler niemandem schadet', 2: 'es der Person sonst gut geht', 3: 'mein Hinweis etwas bringt', 9: 'ein Hinweis friedlich aufgenommen wird' }],
  ['w56', 'Ich stehe vor einem schwierigen Problem.',
    'Ich ziehe mich zurück und denke es allein durch.',
    'Ich berate mich mit Menschen, denen ich vertraue.',
    { 3: 'ich allein Aussicht auf eine Lösung habe', 5: 'ich genug Zeit und Ruhe habe', 6: 'ich jemanden kenne, dem ich vertraue', 8: 'ich allein darüber entscheiden darf' }],
  ['w91', 'In einer Gruppe hält sich jemand nicht an die Regeln.',
    'Ich sehe darüber hinweg, damit die Stimmung gut bleibt.',
    'Es lässt mir keine Ruhe, bis es in Ordnung gebracht ist.',
    { 1: 'niemand dadurch benachteiligt wird', 4: 'mir die Gruppe wirklich etwas bedeutet', 8: 'ich in der Gruppe etwas zu sagen habe', 9: 'die Stimmung in der Gruppe gut ist' }],
  ['w82', 'Jemand, den ich mag, wird schlecht behandelt.',
    'Ich stelle mich davor und nehme es mit den anderen auf.',
    'Ich bin da, höre zu und tröste.',
    { 1: 'die Person im Recht ist', 3: 'mein Eingreifen etwas bewirkt', 5: 'ich die Kraft dafür habe', 9: 'es dabei friedlich bleiben kann' }],
  ['x14', 'Ein eigener Text ist fast fertig, und die Zeit reicht nur noch für einen Durchgang.',
    'Ich suche nach Fehlern.',
    'Ich feile daran, dass er ausdrückt, was ich empfinde.',
    { 1: 'kleine Fehler darin ohne Folgen bleiben', 3: 'der Text Aussicht auf Erfolg hat', 4: 'mir das Thema wirklich nahegeht', 6: 'jemand Verlässliches noch gegenliest' }],
  ['w36', 'Eine Entscheidung steht an.',
    'Ich entscheide zügig und bessere unterwegs nach.',
    'Ich prüfe erst, was schiefgehen könnte.',
    { 1: 'niemand unter einem Irrtum leiden muss', 4: 'mir die Sache wirklich wichtig ist', 5: 'ich Zeit zum Nachdenken habe', 8: 'ich die Entscheidung später ändern kann' }],
  ['w58', 'Jemand verlangt mehr von mir, als ich geben will.',
    'Ich ziehe mich zurück und mache mich rar.',
    'Ich halte dagegen und setze eine klare Grenze.',
    { 1: 'die Forderung berechtigt ist', 2: 'mir die Person am Herzen liegt', 8: 'ich von der Person unabhängig bin', 9: 'wir uns friedlich einigen können' }],
  ['w71', 'Einer Aufgabe fehlt nur noch der Feinschliff.',
    'Mich zieht es schon zur nächsten.',
    'Ich bleibe dran, bis alles stimmt.',
    { 1: 'das Ergebnis auch so schon richtig ist', 4: 'mir die Aufgabe etwas bedeutet', 6: 'auf Hilfe beim Rest Verlass ist', 7: 'mir die Arbeit daran noch Spaß macht' }],
  ['w93', 'Ein freier Tag beginnt.',
    'Ich lasse ihn ruhig auf mich zukommen.',
    'Ich nehme mir etwas vor, das ich schaffen will.',
    { 2: 'jemand den Tag mit mir verbringen will', 5: 'ich ausgeruht bin', 7: 'ich Lust auf etwas Bestimmtes habe', 9: 'die Tage davor ruhig waren' }],
  ['w25', 'In einer vollen Woche bittet mich jemand um Hilfe.',
    'Ich sage zu und stecke selbst zurück.',
    'Ich sage ab und schütze meine Zeit.',
    { 2: 'mir die Person am Herzen liegt', 4: 'mir das Anliegen etwas bedeutet', 5: 'meine Kraft dafür noch reicht', 6: 'die Person auch für mich da wäre' }],
  ['w47', 'Etwas macht mich traurig.',
    'Ich lasse das Gefühl zu und spüre ihm nach.',
    'Ich unternehme etwas, das mich aufheitert.',
    { 2: 'jemand bei mir ist, den ich mag', 4: 'es um etwas wirklich Wichtiges geht', 7: 'ich Lust auf Gesellschaft habe', 8: 'ich an der Lage etwas ändern kann' }],
  ['w69', 'Eine unangenehme Aufgabe wartet auf mich.',
    'Ich male mir aus, was dabei schiefgehen könnte.',
    'Ich beschäftige mich erst einmal mit etwas anderem.',
    { 3: 'ich mir zutraue, sie gut zu lösen', 6: 'mir jemand dabei zur Seite steht', 7: 'ich wenigstens etwas Lust darauf habe', 8: 'ich selbst bestimme, wann ich sie erledige' }],
  ['x24', 'Eine befreundete Person ruft an, und mir geht es selbst nicht gut.',
    'Ich frage nach ihr und kümmere mich um das, was sie braucht.',
    'Ich erzähle, wie es wirklich in mir aussieht.',
    { 2: 'mir die Person sehr nahesteht', 4: 'ich mich von ihr wirklich verstanden fühle', 5: 'ich noch Kraft zum Zuhören habe', 6: 'ich sicher bin, dass es unter uns bleibt' }],
  ['w92', 'Zwei Menschen, die ich mag, haben sich gestritten.',
    'Ich halte mich neutral und lasse beiden ihre Sicht.',
    'Ich gehe auf beide zu und kümmere mich um sie.',
    { 1: 'beide fair miteinander umgehen', 2: 'mir beide gleich nahestehen', 3: 'ich etwas bewirken kann', 9: 'beide bald wieder Frieden schließen' }],
  ['w79', 'Seit Wochen läuft jeder Tag gleich ab.',
    'Ich brauche dringend etwas Neues.',
    'Ich fühle mich wohl in diesem ruhigen Trott.',
    { 4: 'mir diese Tage sinnvoll vorkommen', 7: 'mir die Tage trotzdem Spaß machen', 8: 'ich mir den Ablauf selbst ausgesucht habe', 9: 'die Zeit davor ruhig war' }],
  ['w57', 'Ein neues Thema weckt mein Interesse.',
    'Ich arbeite mich gründlich ein und bleibe lange dabei.',
    'Ich probiere es aus und bin bald beim nächsten.',
    { 3: 'ich das Wissen gut gebrauchen kann', 4: 'mich das Thema tief berührt', 5: 'ich genug Zeit dafür habe', 7: 'mir das Lernen Spaß macht' }],
  ['w35', 'Ich soll etwas tun, das ich noch nie gemacht habe.',
    'Ich lege los und zeige, dass ich es kann.',
    'Ich beobachte erst und mache mich kundig.',
    { 1: 'ein Fehler niemandem schadet', 3: 'ich gute Aussicht auf Erfolg habe', 7: 'es nach Spaß aussieht', 8: 'ich jederzeit abbrechen kann' }],
  ['w13', 'Die Zeit für eine Aufgabe wird knapp.',
    'Ich arbeite sorgfältig weiter, auch wenn es länger dauert.',
    'Ich konzentriere mich auf das, was beim Ergebnis am meisten zählt.',
    { 1: 'Fehler ohne schlimme Folgen bleiben', 2: 'mir am Herzen liegt, wer darauf wartet', 4: 'mir die Aufgabe viel bedeutet', 8: 'ich den Termin verschieben kann' }],
  ['w81', 'Ich ärgere mich über jemanden.',
    'Ich sage es geradeheraus.',
    'Ich beherrsche mich und prüfe, ob mein Ärger berechtigt ist.',
    { 2: 'mir die Person am Herzen liegt', 6: 'ich der Person vertraue', 8: 'ich von der Person unabhängig bin', 9: 'es trotzdem friedlich bleibt' }],
  ['w68', 'Jemand gibt mir eine Anweisung, die mir nicht einleuchtet.',
    'Ich frage nach, um sicherzugehen.',
    'Ich mache es so, wie ich es für richtig halte.',
    { 1: 'die Anweisung niemandem schadet', 6: 'ich der Person vertraue', 8: 'ich die Folgen selbst verantworte', 9: 'eine Nachfrage gut aufgenommen wird' }],
  ['x46', 'Ich komme neu in eine Gruppe.',
    'Ich zeige früh, was an mir anders ist.',
    'Ich halte mich zurück, bis ich weiß, auf wen Verlass ist.',
    { 2: 'mich jemand herzlich aufnimmt', 4: 'mir die Gruppe etwas bedeutet', 7: 'ich Lust auf neue Leute habe', 9: 'dort ein friedlicher Ton herrscht' }],
  ['x61', 'Meine Gruppe ist sich einig, aber ich halte es für falsch.',
    'Ich trage es mit, weil wir zusammenhalten müssen.',
    'Ich widerspreche, weil es nicht richtig ist.',
    { 1: 'dabei niemandem Unrecht geschieht', 3: 'ich die anderen noch umstimmen kann', 6: 'mir jemand den Rücken stärkt', 9: 'die Gruppe Widerspruch friedlich aushält' }],
  ['w26', 'Jemand, der mir wichtig ist, meldet sich lange nicht.',
    'Ich melde mich und frage, ob ich etwas tun kann.',
    'Ich frage mich, ob etwas nicht stimmt.',
    { 5: 'ich gerade Kraft dafür habe', 6: 'ich mir unserer Verbindung sicher bin', 7: 'ich Lust auf ein Treffen habe', 9: 'es zuletzt friedlich zwischen uns war' }],
  ['w72', 'Am selben Abend könnte ich an zwei Orten sein.',
    'Ich gehe dorthin, wo ich mehr erlebe.',
    'Ich gehe dorthin, wo ich mehr gebraucht werde.',
    { 2: 'mir am Herzen liegt, wer mich braucht', 5: 'ich noch genug Kraft habe', 6: 'ich mich auf meine Begleitung verlassen kann', 7: 'ich Lust auf Trubel habe' }],
  ['w37', 'Ein langes Vorhaben hat seinen Reiz verloren.',
    'Ich ziehe es durch, weil ich das Ziel erreichen will.',
    'Ich wende mich etwas zu, das mir mehr Freude macht.',
    { 3: 'das Ziel noch erreichbar ist', 4: 'es mir im Grunde noch etwas bedeutet', 6: 'die anderen zuverlässig mitmachen', 7: 'es zwischendurch noch Spaß macht' }],
  ['w83', 'Ein Vorhaben stockt, weil andere nicht mitziehen.',
    'Ich mache Druck, bis es weitergeht.',
    'Ich stelle mich auf die anderen ein, um doch zum Erfolg zu kommen.',
    { 1: 'die Arbeit gerecht verteilt ist', 3: 'das Vorhaben noch Aussicht auf Erfolg hat', 8: 'ich dort etwas zu bestimmen habe', 9: 'die Stimmung sonst gut ist' }],
  ['w48', 'Eine Bemerkung trifft mich.',
    'Sie geht mir lange nach, und ich ziehe mich verletzt zurück.',
    'Ich gebe sofort Kontra und lasse mir nichts anmerken.',
    { 1: 'die Bemerkung berechtigt ist', 2: 'mir die Person nahesteht', 5: 'ich gerade genug Kraft habe', 8: 'ich der Person gewachsen bin' }],
  ['x94', 'Beim Abendessen fragt jemand, was mit mir los ist.',
    'Ich winke ab, damit der Abend ruhig bleibt.',
    'Ich sage, was mich bewegt, auch wenn die Stimmung kippt.',
    { 4: 'es mich wirklich tief beschäftigt', 5: 'ich Kraft für das Gespräch habe', 6: 'ich allen am Tisch vertraue', 7: 'mir gerade nach Reden ist' }],
  ['w59', 'In einer Runde wird heftig gestritten.',
    'Ich halte mich heraus und beobachte.',
    'Ich versuche, die Wogen zu glätten.',
    { 2: 'mir die Menschen am Herzen liegen', 3: 'ich etwas bewirken kann', 4: 'mir das Thema wichtig ist', 5: 'ich die Kraft dafür habe' }],
  ['w15', 'In einem Gespräch behauptet jemand etwas Falsches.',
    'Ich stelle es richtig.',
    'Ich denke mir meinen Teil.',
    { 1: 'die Behauptung niemandem schadet', 3: 'die Person sich überzeugen lässt', 7: 'ich Lust auf die Diskussion habe', 9: 'die Stimmung dabei gut bleibt' }],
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
    return { id: `a${type}${LETTERS[slot]}`, type, reversed: slot >= 4, get text() { return t(text, STATEMENTS_EN[type][slot]); }, ipip: ipip ?? null };
  }));
  return pages.flat().map((q, i) => Object.assign(q, { nr: i + 1 }));
}

// Ids: "v…" were the pairs of version 1.0.0, "w…" those since 1.0.1. Seven of
// them got a new situation after 2.0.0 and an "x…". Answers to pairs that no
// longer exist stay stored but are not counted.
function buildPairs() {
  return DUELS.map(([id, situation, left, right, conditions], i) => {
    const en = () => PAIRS_EN[id];
    return {
      id,
      get situation() { return t(situation, en()[0]); },
      left: { type: Number(id[1]), get text() { return t(left, en()[1]); } },
      right: { type: Number(id[2]), get text() { return t(right, en()[2]); } },
      conditions: Object.entries(conditions).map(([type, text]) => ({ type: Number(type), get text() { return t(text, en()[3][type]); } })),
      nr: i + 1,
    };
  });
}

export const STATEMENTS = buildStatements();
export const PAIRS = buildPairs();

const chunk = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

// Pages of the questionnaire in order. `key` is used in the URL.
export const SHEETS = [
  ...chunk(STATEMENTS, 9).map((questions, i, all) => ({ part: 1, page: i + 1, pages: all.length, questions })),
  ...chunk(PAIRS, 9).map((questions, i, all) => ({ part: 2, page: i + 1, pages: all.length, questions })),
].map((s, i) => ({ ...s, key: String(i + 1) })).concat([
  { part: 3, key: 'selbst', page: 1, pages: 1, questions: [] },
]);

export const PARTS = [
  { nr: 1, get title() { return t('Aussagen', 'Statements'); }, questions: STATEMENTS },
  { nr: 2, get title() { return t('Vergleiche', 'Comparisons'); }, questions: PAIRS },
  { nr: 3, get title() { return t('Selbstabgleich', 'Self-check'); }, questions: [] },
];

export const QUESTIONS = [...STATEMENTS, ...PAIRS];
