// Start page: profiles with their progress; start, continue, save, delete.
import { db } from './lib/db.js';
import { h, toast, confirmDialog, formatDateTime } from './lib/ui.js';
import { mountHeaderMenu } from './lib/header-menu.js';
import { registerServiceWorker } from './lib/update.js';
import { importBackup } from './lib/backup.js';
import { createProfile, renameProfile, saveStand, sortByUpdate } from './lib/profiles.js';
import { progress } from './lib/scoring.js';
import { nextStep, openFollowUps } from './lib/conditions.js';
import { t, onLangChange } from './lib/i18n.js';

registerServiceWorker();
mountHeaderMenu({ current: 'start' });

const form = document.getElementById('new-form');
const list = document.getElementById('profile-list');
const empty = document.getElementById('empty');
const intro = document.getElementById('intro');

const testUrl = id => `test.html?p=${encodeURIComponent(id)}`;

async function load() {
  const profiles = sortByUpdate(await db.getAll('profiles'));
  list.replaceChildren(...profiles.map(profileItem));
  empty.hidden = profiles.length > 0;
  return profiles;
}

function meter(percent) {
  return h('div', { class: `meter${percent === 100 ? ' is-complete' : ''}`, 'aria-hidden': 'true' },
    h('span', { style: `width:${percent}%` }));
}

function profileItem(profile) {
  const p = progress(profile.answers);
  const next = {
    questions: p.answered ? t('Fortsetzen', 'Continue') : t('Beginnen', 'Start'),
    'follow-ups': t('Nachfragen beantworten', 'Answer follow-ups'),
    'self-check': t('Zum Selbstabgleich', 'To the self-check'),
    done: t('Antworten ansehen', 'View answers'),
  }[nextStep(profile)];
  const followUps = openFollowUps(profile).length;
  const action = (label, onclick) => h('button', { type: 'button', class: 'btn btn-small', onclick }, label);
  return h('li', { class: 'card stack' },
    h('div', { class: 'profile-head' },
      h('span', { class: 'profile-name' }, profile.name),
      h('span', { class: 'muted small' }, t(`zuletzt ${formatDateTime(profile.updatedAt)}`, `last ${formatDateTime(profile.updatedAt)}`))),
    meter(p.percent),
    h('div', { class: 'progress-text' },
      h('strong', {}, t(`${p.percent} % beantwortet`, `${p.percent}% answered`)),
      h('span', { class: 'muted' }, p.open ? t(`${p.open} von ${p.total} Fragen offen`, `${p.open} of ${p.total} questions open`) : t('alle Fragen beantwortet', 'all questions answered'))),
    followUps > 0 && h('p', { class: 'muted small', style: 'margin:0' }, t(`${followUps === 1 ? 'Eine Nachfrage' : `${followUps} Nachfragen`} zu „kommt darauf an“ offen (freiwillig)`,
      `${followUps === 1 ? 'One follow-up' : `${followUps} follow-ups`} to “it depends” open (optional)`)),
    h('div', { class: 'row' },
      h('a', { class: 'btn btn-primary', href: testUrl(profile.id) }, next),
      h('a', { class: 'btn', href: `auswertung.html?p=${encodeURIComponent(profile.id)}` }, t('Auswertung', 'Results'))),
    h('div', { class: 'row' },
      action(t('💾 Stand speichern', '💾 Save snapshot'), () => saveStand(profile.id)),
      action(t('✏️ Umbenennen', '✏️ Rename'), () => rename(profile)),
      action(t('⧉ Duplizieren', '⧉ Duplicate'), () => duplicate(profile)),
      action(t('🗑️ Löschen', '🗑️ Delete'), () => remove(profile))),
  );
}

async function rename(profile) {
  const input = h('input', { type: 'text', maxlength: '80', value: profile.name, 'aria-label': 'Name' });
  const ok = await confirmDialog({ title: t('Profil umbenennen', 'Rename profile'), body: input, confirmLabel: t('Speichern', 'Save') });
  const name = input.value.trim();
  if (ok && name) await renameProfile(profile.id, name);
}

// Plans stay with the original: otherwise both would ask what became of them.
async function duplicate(profile) {
  await createProfile(`${profile.name} (${t('Kopie', 'copy')})`, structuredClone({
    answers: profile.answers, choice: profile.choice, roles: profile.roles, roleAnswers: profile.roleAnswers, conditions: profile.conditions,
  }));
  toast(t('Kopie angelegt – Änderungen daran lassen das Original unberührt.', 'Copy created. Changes to it leave the original untouched.'), { type: 'success' });
}

async function remove(profile) {
  const ok = await confirmDialog({
    title: t('Profil löschen?', 'Delete profile?'),
    body: h('div', {},
      h('p', {}, t(`„${profile.name}“ mit allen Antworten und Vorsätzen wird auf diesem Gerät gelöscht.`, `“${profile.name}” and all its answers and plans will be deleted on this device.`)),
      h('p', { class: 'muted small' }, t('Bereits gespeicherte Dateien bleiben erhalten.', 'Files you have already saved are kept.'))),
    confirmLabel: t('Löschen', 'Delete'),
    danger: true,
  });
  if (ok) await db.delete('profiles', profile.id);
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  try {
    const profile = await createProfile(new FormData(form).get('name'));
    location.href = testUrl(profile.id);
  } catch (err) {
    console.error(err);
    toast(`${t('Profil konnte nicht angelegt werden', 'The profile could not be created')}: ${err.message}`, { type: 'error', timeout: 8000 });
  }
});

document.getElementById('btn-load').addEventListener('click', e => importBackup({ button: e.currentTarget }));

// Re-render after writes from this page, the ☰ import, or another tab.
db.onChange(load);
onLangChange(load);
load()
  .then(profiles => { intro.open = profiles.length === 0; })
  .catch(err => {
    console.error(err);
    toast(`${t('Daten konnten nicht geladen werden', 'Data could not be loaded')}: ${err.message}`, { type: 'error', timeout: 8000 });
  });
// Coming back with the browser's back button restores the page from cache.
addEventListener('pageshow', e => { if (e.persisted) { form.reset(); load(); } });
