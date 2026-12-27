// German and English. There is no dictionary of keys: every text stands in
// both languages where it is used, t('Ja', 'Yes'), so none can be missing.
// Test content: lib/items.en.js and lib/types.en.js.
// Static HTML marks elements with lang="de" / lang="en" (style.css hides the
// other one) and attributes with data-en-<name>, data-en for <title>.
//
// The first visit follows the browser; the switch in the header is remembered.
// Without a DOM (Node tests) the language is German.
import { APP_ID } from './config.js';
import { settings } from './settings.js';

export const LANGS = ['de', 'en'];
const ATTRIBUTES = ['alt', 'aria-label', 'placeholder', 'content'];

let lang = null;
const listeners = new Set();

function detect() {
  if (typeof document === 'undefined') return 'de';
  const stored = settings.get('lang');
  if (LANGS.includes(stored)) return stored;
  return /^de\b/i.test(navigator.language || '') ? 'de' : 'en';
}

export const getLang = () => (lang ??= detect());
export const t = (de, en) => (getLang() === 'en' ? en : de);
export const locale = () => t('de-DE', 'en-GB');

// Brings <html lang>, <title> and translated attributes in line. The German
// original is kept in data-de…, so switching back restores it.
function applyToDocument() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = getLang();
  const title = document.querySelector('title[data-en]');
  if (title) {
    title.dataset.de ??= title.textContent;
    document.title = t(title.dataset.de, title.dataset.en);
  }
  for (const name of ATTRIBUTES) {
    for (const el of document.querySelectorAll(`[data-en-${name}]`)) {
      if (!el.hasAttribute(`data-de-${name}`)) el.setAttribute(`data-de-${name}`, el.getAttribute(name) ?? '');
      el.setAttribute(name, el.getAttribute(`data-${getLang()}-${name}`));
    }
  }
}

/** Switches at once: pages re-render through onLangChange(), without reload. */
export function setLang(next, { persist = true } = {}) {
  if (!LANGS.includes(next) || next === getLang()) return;
  lang = next;
  if (persist) settings.set('lang', next);
  applyToDocument();
  listeners.forEach(fn => fn(next));
}

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

let started = false;

/** Call once per page (mountHeaderMenu does): applies and follows other tabs. */
export function initLang() {
  applyToDocument();
  if (started) return;
  started = true;
  addEventListener('storage', e => {
    if (e.key === `${APP_ID}:lang`) setLang(settings.get('lang'), { persist: false });
  });
}
