// Radar chart drawn over the Enneagram symbol: nine points on a circle (9 at
// the top, then clockwise), the triangle 3-6-9 and the hexad 1-4-2-8-5-7,
// values 0..100 as concentric rings. Plain SVG, no library. The figure carries
// digits only; type names appear in the tooltip and the table.
import { h } from './ui.js';
import { TYPES } from './types.js';
import { t as tr } from './i18n.js';

const R = 200;
const SVG_NS = 'http://www.w3.org/2000/svg';

export const TRIANGLE = [3, 6, 9];
export const HEXAD = [1, 4, 2, 8, 5, 7];

/** Point of `type` (1..9) at `radius`; fractions of a type are allowed. */
export function typePoint(type, radius) {
  const angle = (type * 40 * Math.PI) / 180; // 0 = top, clockwise
  return { x: radius * Math.sin(angle), y: -radius * Math.cos(angle) };
}

/** Value 0..100 → radius. 0 is a small ring, not the centre point. */
export function valueRadius(value) {
  return R * (0.1 + 0.9 * (value / 100));
}

const rounded = e => (e.total === null ? '–' : String(Math.round(e.total)));
export const signed = n => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

// Every series differs in colour AND marker shape AND dash pattern, so that
// identity never depends on colour vision alone. Colours: style.css.
export const SERIES_STYLES = [
  { shape: 'circle', dash: '' },
  { shape: 'square', dash: '9 4' },
  { shape: 'diamond', dash: '3 3' },
  { shape: 'triangle', dash: '12 4 3 4' },
  { shape: 'down', dash: '6 3' },
  { shape: 'cross', dash: '1.5 4' },
];

function svg(tag, attrs = {}, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== '') el.setAttribute(k, v);
  el.append(...children);
  return el;
}

const fmt = n => Math.round(n * 100) / 100;
const points = list => list.map(p => `${fmt(p.x)},${fmt(p.y)}`).join(' ');

function marker(shape, { x, y }, size = 5.5) {
  const s = size;
  const poly = list => svg('polygon', { points: points(list.map(([dx, dy]) => ({ x: x + dx, y: y + dy }))) });
  if (shape === 'square') return poly([[-s, -s], [s, -s], [s, s], [-s, s]].map(([a, b]) => [a * 0.88, b * 0.88]));
  if (shape === 'diamond') return poly([[0, -s * 1.3], [s * 1.3, 0], [0, s * 1.3], [-s * 1.3, 0]]);
  if (shape === 'triangle') return poly([[0, -s * 1.3], [s * 1.2, s * 0.9], [-s * 1.2, s * 0.9]]);
  if (shape === 'down') return poly([[0, s * 1.3], [s * 1.2, -s * 0.9], [-s * 1.2, -s * 0.9]]);
  if (shape === 'cross') {
    const a = s * 1.2;
    const b = s * 0.45;
    return poly([[-b, -a], [b, -a], [b, -b], [a, -b], [a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b]]);
  }
  return svg('circle', { cx: fmt(x), cy: fmt(y), r: s });
}

/** Small line + marker sample used in legends. */
export function legendKey(slot) {
  const style = SERIES_STYLES[slot];
  const m = marker(style.shape, { x: 18, y: 8 }, 4.5);
  m.setAttribute('class', 'radar-marker');
  return svg('svg', { class: `series-key series-${slot + 1}`, viewBox: '0 0 36 16', width: 36, height: 16, 'aria-hidden': 'true' },
    svg('line', { x1: 0, y1: 8, x2: 36, y2: 8, class: 'radar-line', 'stroke-dasharray': style.dash }),
    m);
}

function sector(type) {
  const a = typePoint(type - 0.5, R + 40);
  const b = typePoint(type + 0.5, R + 40);
  return `M 0 0 L ${fmt(a.x)} ${fmt(a.y)} A ${R + 40} ${R + 40} 0 0 1 ${fmt(b.x)} ${fmt(b.y)} Z`;
}

/**
 * series: [{ label, slot, scores }] with scores from lib/scoring.js.
 * `range`: the values are differences from -range to +range instead of 0..100;
 * zero is the emphasised ring in the middle.
 * Returns a DOM node: the SVG plus a tooltip listing all series for the type
 * under the pointer / keyboard focus.
 */
export function renderRadar(series, { range = null } = {}) {
  const position = v => (range ? 50 + (v / range) * 50 : v);
  const text = e => (range ? signed(e.total) : rounded(e));
  const types = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const tooltip = h('div', { class: 'radar-tooltip', role: 'status' });
  tooltip.hidden = true;

  const chart = svg('svg', {
    viewBox: '-250 -250 500 488', class: 'radar', role: 'group',
    'aria-label': `${range ? tr('Unterschiede zum allgemeinen Bild in Punkten', 'Differences from the general picture in points') : tr('Enneagramm-Profil, Werte 0 bis 100', 'Enneagram profile, values 0 to 100')}: ${series.map(s => s.label).join(', ') || tr('keine Daten', 'no data')}`,
  });

  for (let v = 0; v <= 100; v += 10) chart.append(svg('circle', { class: v === 50 ? 'radar-ring radar-ring-middle' : 'radar-ring', r: valueRadius(v) }));
  for (const t of types) {
    const p = typePoint(t, R);
    chart.append(svg('line', { class: 'radar-spoke', x1: 0, y1: 0, x2: fmt(p.x), y2: fmt(p.y) }));
  }
  chart.append(svg('circle', { class: 'radar-symbol', r: R }));
  for (const shape of [TRIANGLE, HEXAD]) {
    chart.append(svg('polygon', { class: 'radar-symbol', points: points(shape.map(t => typePoint(t, R))) }));
  }

  const vertices = s => s.scores.map(e => typePoint(e.type, valueRadius(position(e.total ?? 0))));
  for (const s of series) {
    chart.append(svg('polygon', { class: `radar-area series-${s.slot + 1}`, points: points(vertices(s)) }));
  }
  for (const s of series) {
    const style = SERIES_STYLES[s.slot];
    const g = svg('g', { class: `series-${s.slot + 1}` },
      svg('polygon', { class: 'radar-line', points: points(vertices(s)), 'stroke-dasharray': style.dash }));
    for (const p of vertices(s)) {
      const m = marker(style.shape, p);
      m.setAttribute('class', 'radar-marker');
      g.append(m);
    }
    chart.append(g);
  }

  // Ring values along the gap between 9 and 1.
  for (const v of range ? [-range, 0, range] : [20, 40, 60, 80, 100]) {
    const p = typePoint(0.5, valueRadius(position(v)));
    chart.append(svg('text', { class: 'radar-tick', x: fmt(p.x), y: fmt(p.y) }, range ? signed(v) : String(v)));
  }

  for (const t of types) {
    const p = typePoint(t, R + 27);
    chart.append(svg('g', { class: 'radar-point' },
      svg('circle', { cx: fmt(p.x), cy: fmt(p.y), r: 17 }),
      svg('text', { x: fmt(p.x), y: fmt(p.y) }, String(t))));
  }

  const show = (t, path) => {
    const name = TYPES[t - 1].name;
    tooltip.replaceChildren(
      h('strong', {}, `${tr('Typ', 'Type')} ${t} · ${name}`),
      ...series.map(s => h('div', { class: 'radar-tooltip-row' },
        legendKey(s.slot),
        h('span', { class: 'radar-tooltip-name' }, s.label),
        h('b', {}, text(s.scores[t - 1])))));
    // Keep the box on the opposite side of the pointed-at type.
    tooltip.dataset.side = t <= 4 ? 'left' : 'right';
    tooltip.hidden = false;
    chart.querySelector('.radar-hit.is-active')?.classList.remove('is-active');
    path.classList.add('is-active');
  };
  const hide = () => {
    tooltip.hidden = true;
    chart.querySelector('.radar-hit.is-active')?.classList.remove('is-active');
  };

  for (const t of types) {
    const label = `${tr('Typ', 'Type')} ${t} ${TYPES[t - 1].name}: ${series.map(s => `${s.label} ${text(s.scores[t - 1])}`).join(', ')}`;
    const path = svg('path', { class: 'radar-hit', d: sector(t), tabindex: 0, 'aria-label': label });
    path.addEventListener('pointerenter', () => show(t, path));
    path.addEventListener('click', () => show(t, path));
    path.addEventListener('focus', () => show(t, path));
    path.addEventListener('blur', hide);
    chart.append(path);
  }
  chart.addEventListener('pointerleave', hide);

  return h('div', { class: 'radar-wrap' }, chart, tooltip);
}
