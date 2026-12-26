// About page: method, limits, privacy, licences — plus the list of sources
// generated from the test content itself, so it can't go out of date.
import { h } from './lib/ui.js';
import { mountHeaderMenu } from './lib/header-menu.js';
import { registerServiceWorker } from './lib/update.js';
import { STATEMENTS } from './lib/items.js';

registerServiceWorker();
mountHeaderMenu({ current: 'about' });

document.getElementById('ipip-count').textContent = `${STATEMENTS.filter(q => q.ipip).length} der ${STATEMENTS.length}`;

document.getElementById('sources').replaceChildren(
  h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Aussage'), h('th', { scope: 'col' }, 'Typ'), h('th', { scope: 'col' }, 'IPIP-Nr.'))),
  h('tbody', {}, ...[...STATEMENTS].sort((a, b) => a.id.localeCompare(b.id)).map(q =>
    h('tr', {},
      h('td', {}, q.text),
      h('td', {}, `${q.type}${q.reversed ? ' (umgekehrt)' : ''}`),
      h('td', {}, q.ipip ?? 'eigene')))));
