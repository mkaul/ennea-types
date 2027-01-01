#!/usr/bin/env node
// Do the links in lib/near-misses.js still hit an entry, under the same title?
//   npm run check:links                      maps from GitHub (needs network)
//   npm run check:links -- ../near-misses    maps from a local clone
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NEAR_MISSES } from '../lib/near-misses.js';

const local = process.argv[2];
const REMOTE = 'https://raw.githubusercontent.com/mkaul/near-misses/main/map-editor/maps/';

async function load(map) {
  if (local) return JSON.parse(await readFile(path.join(local, 'map-editor/maps', `${map}.json`), 'utf8'));
  const res = await fetch(`${REMOTE}${map}.json`);
  if (!res.ok) throw new Error(`${map}.json: HTTP ${res.status}`);
  return res.json();
}

const links = NEAR_MISSES.flatMap((list, i) => list.map(([map, id, de, en]) => ({ type: i + 1, map, id, de, en })));
const names = [...new Set(links.map(l => l.map))];
const maps = Object.fromEntries(await Promise.all(names.map(async m => [m, await load(m)])));
let errors = 0;
for (const { type, map, id, de, en } of links) {
  const entry = maps[map].entries.find(e => e.id === id);
  // The heading of the entry; on some maps the label at the point is shorter.
  const title = lang => entry[lang].name ?? entry[lang].label;
  const problem = !entry ? 'Eintrag fehlt'
    : title('de') !== de || title('en') !== en ? `heißt jetzt „${title('de')}“ / “${title('en')}”` : null;
  if (problem) { errors++; console.error(`✗ Typ ${type}: ${map}#${id} ${problem}`); }
}
if (errors) process.exit(1);
console.log(`✓ ${links.length} Links zu Near Misses stimmen`);
