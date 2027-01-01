// Links from the type descriptions to the sister project "Near Misses":
// sentences on the spiritual path that are almost true and just miss. Two per
// type, each from a different map, chosen by motive (`fixation` in types.js).
// The choice is our own interpretation. Pure data, no DOM; nothing is loaded
// from there. `npm run check:links` compares ids and titles with the maps.
import { getLang, t } from './i18n.js';

export const NEAR_MISSES_URL = 'https://mkaul.github.io/near-misses/';

const MAPS = {
  buddha: () => t('Buddhismus', 'Buddhism'),
  christ: () => t('Christentum', 'Christianity'),
  islam: () => t('Islam', 'Islam'),
  nonduality: () => t('Nondualität', 'Nonduality'),
};

// Index 0 = type 1: [map, entry id, German title, English title]
export const NEAR_MISSES = [
  [['islam', 'richter', 'Gott ist nur Richter', 'God is only a judge'], ['christ', 'buchstabe', 'Der Buchstabe', 'The letter']],
  [['buddha', 'bindung', 'Güte als Anhänglichkeit', 'Kindness as clinging'], ['islam', 'lieferant', 'Gott als Lieferant', 'God as supplier']],
  [['islam', 'riya', 'Augendienerei', 'Showing off'], ['buddha', 'stufen', 'Erleuchtung als Leistungssport', 'Awakening as competitive sport']],
  [['nonduality', 'gipfel', 'Dem großen Erlebnis nachjagen', 'Chasing the big experience'], ['islam', 'zustaende', 'Zustände sammeln', 'Collecting states']],
  [['nonduality', 'zeuge', 'Ich bin nur der Beobachter', 'I’m just the observer'], ['islam', 'wissen', 'Wissen ohne Herz', 'Knowledge without heart']],
  [['islam', 'scheich', 'Der falsche Scheich', 'The false shaykh'], ['christ', 'griff', 'Gott im Griff', 'God in my grip']],
  [['christ', 'kreuz', 'Am Kreuz vorbei', 'Past the cross'], ['buddha', 'bypass', 'Spirituelles Umgehen', 'Spiritual bypassing']],
  [['nonduality', 'impuls', 'Einfach rauslassen', 'Just let it out'], ['christ', 'kraft', 'Aus eigener Kraft', 'By my own strength']],
  [['nonduality', 'einverstanden', 'Mit allem einverstanden sein', 'Agreeing with everything'], ['christ', 'ruhen', 'Nur noch ruhen', 'Only resting']],
];

/** Links for one type (1–9) in the current language. */
export const nearMissesOf = type => NEAR_MISSES[type - 1].map(([map, id, de, en]) => ({
  href: `${NEAR_MISSES_URL}map-${map}.html?lang=${getLang()}#${id}`,
  title: t(de, en),
  map: MAPS[map](),
}));

export const nearMissesHome = () => `${NEAR_MISSES_URL}?lang=${getLang()}`;
