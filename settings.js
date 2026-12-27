import { requestPersistence, storageInfo } from './lib/db.js';
import { h, toast, formatBytes } from './lib/ui.js';
import { mountHeaderMenu } from './lib/header-menu.js';
import { registerServiceWorker, getRegistration, getVersion, checkForUpdate } from './lib/update.js';
import { t, onLangChange } from './lib/i18n.js';

registerServiceWorker();
mountHeaderMenu({ current: 'settings' });

const $ = id => document.getElementById(id);

// ── Storage ─────────────────────────────────────────────────────────────────

const badge = (ok, yes, no) => h('span', { class: `badge ${ok ? 'badge-ok' : 'badge-warn'}` }, ok ? yes : no);

async function showStorage() {
  const { persisted, usage, quota } = await storageInfo();
  $('storage-persisted').replaceChildren(badge(persisted, t('ja', 'yes'), t('nein', 'no')));
  $('storage-usage').textContent = quota ? `${formatBytes(usage)} ${t('von', 'of')} ${formatBytes(quota)}` : t('unbekannt', 'unknown');
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  $('standalone').replaceChildren(badge(standalone, t('ja', 'yes'), t('nein – im Browser-Tab', 'no, in a browser tab')));
}

$('btn-persist').addEventListener('click', async () => {
  const granted = await requestPersistence();
  toast(granted ? t('Speicher ist dauerhaft.', 'Storage is persistent.')
    : t('Vom Browser abgelehnt – App zum Home-Bildschirm hinzufügen hilft meist.', 'Refused by the browser. Adding the app to the home screen usually helps.'),
    { type: granted ? 'success' : 'info', timeout: 5000 });
  showStorage();
});

// ── App info ────────────────────────────────────────────────────────────────

async function showAppInfo() {
  $('app-version').textContent = (await getVersion()) || '–';
  const reg = await getRegistration();
  $('sw-state').textContent = !('serviceWorker' in navigator) ? t('nicht unterstützt', 'not supported')
    : !reg ? t('nicht registriert', 'not registered')
    : [reg.active && t('aktiv', 'active'), reg.waiting && t('Update wartet', 'update waiting'), reg.installing && t('installiert gerade', 'installing'),
      navigator.serviceWorker.controller ? t('steuert diese Seite', 'controls this page') : t('steuert diese Seite noch nicht', 'does not control this page yet')]
      .filter(Boolean).join(' · ');
  $('cache-list').textContent = 'caches' in self ? (await caches.keys()).join(', ') || '–' : '–';
}

function showOnline() {
  $('online-state').textContent = navigator.onLine ? t('online (wird nur für Updates gebraucht)', 'online (only needed for updates)') : t('offline – alles funktioniert weiter', 'offline, everything keeps working');
}

$('btn-update-settings').addEventListener('click', e => checkForUpdate(e.currentTarget));
addEventListener('online', showOnline);
addEventListener('offline', showOnline);

function showAll() {
  showStorage();
  showAppInfo();
  showOnline();
}

onLangChange(showAll);
showAll();
