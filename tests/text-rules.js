// Editorial rules for the nine type texts (lib/types.js, lib/types.en.js),
// see docs/KONZEPT-ENTWICKLUNG.md, section 6. Pure function, no DOM. It returns
// every violation at once, worded for whoever edited the texts by hand.

const FIELDS = ['name', 'motive', 'portrait', 'fixation', 'block', 'signs', 'direction', 'step', 'strengths', 'pressure', 'question', 'contrast', 'path'];

// Allowed distance from the median of the other eight types: a quarter, but at
// least 40 characters, because short texts vary more in proportion.
const TOLERANCE = 0.25;
const MIN_TOLERANCE = 40;

const FORMS = {
  de: {
    fixation: [/^Du glaubst insgeheim, .+\. Also .+\.$/, '„Du glaubst insgeheim, … . Also … .“'],
    direction: [/^Vo[mn] .+ zu[mr] [^.]+\. [^.]+ bleibt dir\. Dazu kommt[^.]+\.$/, 'genau drei Sätze: „Vom … zum … . … bleibt dir. Dazu kommt … .“'],
    path: [/^[^.?]+, oder [^.?]+\?$/, 'eine Frage: „…, oder …?“'],
    step: [/^Wenn (ich|mich|mir) [^.]+, dann [^.]+\.$/, 'ein Satz: „Wenn ich/mich/mir …, dann … .“'],
  },
  en: {
    fixation: [/^Secretly you believe that .+\. So .+\.$/, '“Secretly you believe that … . So … .”'],
    direction: [/^From .+ to [^.]+\. You keep your [^.]+\. Added to it is [^.]+\.$/, 'genau drei Sätze: “From … to … . You keep your … . Added to it is … .”'],
    path: [/^[^.?]+, or [^.?]+\?$/, 'eine Frage: “…, or …?”'],
    step: [/^If [^.]+, then I [^.]+\.$/, 'ein Satz: “If …, then I … .”'],
  },
};

// A rough check by typical words; it cannot understand a sentence.
const TAKES_AWAY = {
  de: /(?<!\p{L})(fällt|fallen|fiele|geht|gehen)( \p{L}+)? (weg|verloren)(?!\p{L})|(?<!\p{L})(wegfall|entfall|entfäll|verschwind|verlier|aufhör|aufgeb|ableg|loslass|loswerd)\p{L}*|(?<!\p{L})(hört|hörst|hören|gibst|legst) [^.]*(?<!\p{L})(auf|ab)(?!\p{L})|(?<!\p{L})(nicht|nichts|kein\p{L}*) mehr(?!\p{L})|(?<!\p{L})weniger(?!\p{L})/iu,
  en: /\b(falls?|goes|go) away\b|\b(disappear|vanish|los(e|es|ing)|drops?|stops?|giv(e|es|ing) up|let(s|ting)? go)\b|\b(no longer|no more|any ?more|less)\b/i,
};

const LANG = { de: 'Deutsch', en: 'Englisch' };
const textOf = value => [value].flat().join(' ');
const median = list => {
  const s = [...list].sort((a, b) => a - b);
  return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2;
};

/** → list of messages, empty if all rules are kept. */
export function textRuleViolations(types, lang) {
  const found = [];
  const report = (rule, field, message) => found.push(`Regel „${rule}“ verletzt (${LANG[lang]}, ${field}): ${message}`);
  const missing = types.flatMap((type, i) => FIELDS.filter(f => !textOf(type[f] ?? '').trim()).map(f => [f, i + 1]));
  for (const [field, n] of missing) report('vollständig', field, `Bei Typ ${n} fehlt der Text.`);
  if (missing.length) return found; // the other rules need all texts

  for (const field of FIELDS) {
    const lengths = types.map(type => textOf(type[field]).length);
    lengths.forEach((length, i) => {
      const others = lengths.filter((_, j) => j !== i);
      const middle = median(others);
      const allowed = Math.max(middle * TOLERANCE, MIN_TOLERANCE);
      if (Math.abs(length - middle) <= allowed) return;
      const limit = length > middle ? `höchstens ${Math.floor(middle + allowed)}` : `mindestens ${Math.ceil(middle - allowed)}`;
      report('gleiche Gewichtung', field, `Typ ${i + 1} hat hier ${length} Zeichen, die anderen haben ${Math.min(...others)} bis ${Math.max(...others)}. Erlaubt sind ${limit}.`);
    });
  }

  const takesAway = types.flatMap((type, i) => {
    const word = TAKES_AWAY[lang].exec(type.direction)?.[0];
    return word ? [{ n: i + 1, word }] : [];
  });
  for (const { n, word } of takesAway) {
    report('Die Richtung nimmt nichts weg', 'direction', `${takesAway.length === 1 ? 'Nur ' : ''}Typ ${n} bekommt hier gesagt, was an ihm verschwinden soll („${word}“).`);
  }

  types.forEach((type, i) => {
    const n = i + 1;
    for (const [field, [pattern, form]] of Object.entries(FORMS[lang])) {
      if (!pattern.test(type[field])) report('gleicher Aufbau', field, `Typ ${n} weicht ab. Vorgesehen ist ${form}`);
    }
    if (type.portrait.length !== 2) report('gleicher Aufbau', 'portrait', `Typ ${n} hat ${type.portrait.length} Absätze, vorgesehen sind 2.`);
    if (type.signs.length !== 3) report('gleicher Aufbau', 'signs', `Typ ${n} hat ${type.signs.length} Anzeichen, vorgesehen sind 3.`);
    if (!/^[„“]/.test(type.signs[0])) report('gleicher Aufbau', 'signs', `Bei Typ ${n} muss das erste Anzeichen mit einem wörtlichen Gedanken in Anführungszeichen beginnen.`);
    for (const field of ['portrait', 'fixation', 'block']) {
      const text = textOf(type[field]);
      const hint = /\bType?\b|\d/.exec(text)?.[0] ?? (text.toLowerCase().includes(type.name.toLowerCase()) ? type.name : null);
      if (hint) report('Der Selbstabgleich verrät den Typ nicht', field, `Bei Typ ${n} steht „${hint}“ im Text.`);
    }
  });

  const seen = new Map();
  types.forEach((type, i) => {
    for (const text of [...type.signs, type.direction, type.step, type.path]) {
      if (seen.has(text)) report('kein Satz doppelt', 'signs, direction, step, path', `Typ ${seen.get(text)} und Typ ${i + 1} haben denselben Text: ${text}`);
      else seen.set(text, i + 1);
    }
  });
  return found;
}
