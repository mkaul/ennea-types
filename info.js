// About page: method, limits, privacy, licences — plus the list of sources
// generated from the test content itself, so it can't go out of date.
import { h } from './lib/ui.js';
import { mountHeaderMenu } from './lib/header-menu.js';
import { registerServiceWorker } from './lib/update.js';
import { STATEMENTS } from './lib/items.js';
import { t, onLangChange } from './lib/i18n.js';

registerServiceWorker();
mountHeaderMenu({ current: 'about' });

// The sentences around the number stand in info.html, once per language.
const ipipCount = STATEMENTS.filter(q => q.ipip).length;
for (const el of document.querySelectorAll('.ipip-count')) el.textContent = `${ipipCount} ${el.dataset.of} ${STATEMENTS.length}`;

function showSources() {
  document.getElementById('sources').replaceChildren(
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, t('Aussage', 'Statement')), h('th', { scope: 'col' }, t('Typ', 'Type')), h('th', { scope: 'col' }, t('IPIP-Nr.', 'IPIP no.')))),
    h('tbody', {}, ...[...STATEMENTS].sort((a, b) => a.id.localeCompare(b.id)).map(q =>
      h('tr', {},
        h('td', {}, q.text),
        h('td', {}, `${q.type}${q.reversed ? t(' (umgekehrt)', ' (reversed)') : ''}`),
        h('td', {}, q.ipip ?? t('eigene', 'own'))))));
}

onLangChange(showSources);
showSources();
