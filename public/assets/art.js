// art.js: every drawing in the nursery, generated as SVG with DOM calls.
// No image files and no innerHTML: words from the address only ever go in as text nodes.
import { stitchWord } from './seed.js';

const NS = 'http://www.w3.org/2000/svg';
export const INK = { plum: '#3B2340', cream: '#FFF6E5', leaf: '#2F6B3F', coral: '#FF7A66', butter: '#FFD166', sky: '#BDE3EF' };
const STITCH = 'rgba(59,35,64,.38)';

/** Create an SVG element. Strings in `kids` become text nodes, never markup. */
export function el(tag, attrs = {}, kids = []) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value !== null && value !== undefined && value !== false) node.setAttribute(key, String(value));
  }
  for (const kid of [].concat(kids)) if (kid !== null && kid !== undefined && kid !== false) node.append(kid);
  return node;
}

let uid = 0;
const nextId = (prefix) => `${prefix}${++uid}`;
const r1 = (n) => Math.round(n * 10) / 10;

function heartPath(x, y, s) {
  return `M${r1(x)} ${r1(y + s * 0.9)}C${r1(x - s * 1.5)} ${r1(y - s * 0.1)} ${r1(x - s * 0.8)} ${r1(y - s * 1.1)} ${r1(x)} ${r1(y - s * 0.35)}C${r1(x + s * 0.8)} ${r1(y - s * 1.1)} ${r1(x + s * 1.5)} ${r1(y - s * 0.1)} ${r1(x)} ${r1(y + s * 0.9)}Z`;
}

function starPath(x, y, r) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r * 0.45 : r;
    d += (i ? 'L' : 'M') + r1(x + Math.cos(a) * rad) + ' ' + r1(y + Math.sin(a) * rad);
  }
  return d + 'Z';
}

function sparkPath(x, y, r) {
  return `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;
}

/** Pattern marks spread over a box. The caller clips them to a shape. */
function patternMarks(kind, color, box, density = 1) {
  const { x, y, w, h } = box;
  const size = Math.min(w, h);
  const g = el('g', { fill: color });
  const spots = [[0.28, 0.3], [0.7, 0.24], [0.5, 0.62], [0.2, 0.78], [0.82, 0.72], [0.46, 0.1], [0.64, 0.92]];
  const count = 3 + density * 2;
  if (kind === 'spots') {
    spots.slice(0, count).forEach(([px, py], i) =>
      g.append(el('circle', { cx: r1(x + px * w), cy: r1(y + py * h), r: r1(size * (i % 2 ? 0.08 : 0.12)) })));
  } else if (kind === 'hearts') {
    spots.slice(0, count - 1).forEach(([px, py]) => g.append(el('path', { d: heartPath(x + px * w, y + py * h, size * 0.1) })));
  } else if (kind === 'stars') {
    spots.slice(0, count - 1).forEach(([px, py], i) => g.append(el('path', { d: starPath(x + px * w, y + py * h, size * (i % 2 ? 0.09 : 0.13)) })));
  } else if (kind === 'stripes') {
    g.setAttribute('fill', 'none');
    const bands = density > 1 ? 3 : 2;
    for (let k = 1; k <= bands; k++) {
      const yy = y + (h * k) / (bands + 1);
      const q = w / 4;
      g.append(el('path', {
        d: `M${r1(x - 4)} ${r1(yy)}q${r1(q)} -5 ${r1(q * 2)} 0t${r1(q * 2)} 0t${r1(q * 2)} 0`,
        stroke: color, 'stroke-width': r1(size * 0.14), 'stroke-linecap': 'round'
      }));
    }
  } else {
    g.setAttribute('fill', 'none');
    const rows = density > 1 ? 2 : 1;
    for (let k = 1; k <= rows; k++) {
      const yy = y + (h * k) / (rows + 1);
      const step = size * 0.16;
      let d = `M${r1(x - 4)} ${r1(yy)}`;
      for (let xx = x - 4, up = true; xx < x + w + step; xx += step, up = !up) d += `L${r1(xx + step)} ${r1(yy + (up ? -step : step) * 0.7)}`;
      g.append(el('path', { d, stroke: color, 'stroke-width': r1(size * 0.07), 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    }
  }
  return g;
}

/** A felt shape: fill, clipped pattern, and an inner dashed stitch. */
function feltShape(d, felt, pattern, accent, box, stitchTransform, density = 1, stitchColor = STITCH) {
  const id = nextId('clip');
  return el('g', {}, [
    el('defs', {}, el('clipPath', { id }, el('path', { d }))),
    el('path', { d, fill: felt.base, stroke: felt.shade, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }),
    el('g', { 'clip-path': `url(#${id})`, opacity: 0.92 }, patternMarks(pattern, accent, box, density)),
    el('path', { d, fill: 'none', stroke: stitchColor, 'stroke-width': 1.5, 'stroke-dasharray': '3.5 3', transform: stitchTransform })
  ]);
}

/** Striped scarf knitted from the colours of earlier butterflies. */
function makeScarf(colors, x, y, w, h, tail = true) {
  const id = nextId('scarf');
  const g = el('g', { class: 'scarf' });
  const stripes = el('g', { 'clip-path': `url(#${id})` });
  for (let i = 0, sx = x; sx < x + w; i++, sx += 5) stripes.append(el('rect', { x: r1(sx), y, width: 5.4, height: h, fill: colors[i % colors.length] }));
  g.append(
    el('defs', {}, el('clipPath', { id }, el('rect', { x, y, width: w, height: h, rx: h / 2 }))),
    stripes,
    el('rect', { x, y, width: w, height: h, rx: h / 2, fill: 'none', stroke: INK.plum, 'stroke-width': 1.3, opacity: 0.75 })
  );
  if (tail) {
    const tw = Math.max(6, h * 0.8);
    const th = h * 2.2;
    const t = el('g', { transform: `translate(${r1(x + w * 0.66)} ${r1(y + h * 0.4)}) rotate(16)` });
    for (let i = 0; i * 4 < th; i++) t.append(el('rect', { x: 0, y: i * 4, width: tw, height: 4.4, fill: colors[(i + 1) % colors.length] }));
    t.append(
      el('rect', { x: 0, y: 0, width: tw, height: th, fill: 'none', stroke: INK.plum, 'stroke-width': 1.2, opacity: 0.75 }),
      el('path', { d: `M1.5 ${r1(th)}v3.5M${r1(tw / 2)} ${r1(th)}v4M${r1(tw - 1.5)} ${r1(th)}v3.5`, stroke: colors[0], 'stroke-width': 1.6, 'stroke-linecap': 'round' })
    );
    g.append(t);
  }
  return g;
}

function face({ eyes = [-4, 9], eyeY = -3, eyeRx = 5.6, eyeRy = 6.6, pupil = 3.6, cheeks = [[-10, 7], [16, 6]], cheek = [4.6, 3], mouth = 'M0 6.5q3.2 3.6 6.4 0', line = 1.8 } = {}) {
  const f = el('g', { class: 'face' });
  for (const ex of eyes) {
    f.append(el('g', { class: 'eye' }, [
      el('ellipse', { cx: ex, cy: eyeY, rx: eyeRx, ry: eyeRy, fill: '#fff', stroke: INK.plum, 'stroke-width': 1.1 }),
      el('g', { class: 'pupil', 'data-reach': r1(Math.min(eyeRx, eyeRy) - pupil) }, [
        el('circle', { cx: r1(ex + pupil * 0.3), cy: r1(eyeY + pupil * 0.25), r: pupil, fill: INK.plum }),
        el('circle', { cx: r1(ex - pupil * 0.1), cy: r1(eyeY - pupil * 0.4), r: r1(pupil * 0.4), fill: '#fff' })
      ])
    ]));
  }
  for (const [cx, cy] of cheeks) f.append(el('ellipse', { class: 'cheek', cx, cy, rx: cheek[0], ry: cheek[1], fill: INK.coral, opacity: 0.6 }));
  f.append(el('path', { d: mouth, fill: 'none', stroke: INK.plum, 'stroke-width': line, 'stroke-linecap': 'round' }));
  return f;
}

/* ------------------------------------------------------------------ scene */

function cloud(x, y, s) {
  const d = 'M-36 10C-44 10 -44 -4 -34 -5C-34 -18 -16 -22 -10 -12C-6 -26 18 -26 20 -10C30 -14 40 -4 34 6C38 10 34 12 30 12Z';
  return el('g', { transform: `translate(${x} ${y}) scale(${s})`, class: 'day-only' }, el('g', { class: 'drift' }, [
    el('path', { d, fill: INK.plum, opacity: 0.08, transform: 'translate(2 4)' }),
    el('path', { d, fill: '#FFFDF7', stroke: 'rgba(59,35,64,.18)', 'stroke-width': 1.5 }),
    el('path', { d, fill: 'none', stroke: 'rgba(59,35,64,.22)', 'stroke-width': 1.2, 'stroke-dasharray': '3 3', transform: 'scale(.82)' })
  ]));
}

function branchLeaf(x, y, rot, s, color) {
  return el('g', { transform: `translate(${x} ${y}) rotate(${rot}) scale(${s})` }, [
    el('path', { class: 'leafy', d: 'M0 0C6 -11 22 -13 32 0C22 12 6 10 0 0Z', fill: color, stroke: 'rgba(31,68,41,.6)', 'stroke-width': 1.4 }),
    el('path', { d: 'M2 0C12 -1 22 -1 29 0', fill: 'none', stroke: 'rgba(255,246,229,.75)', 'stroke-width': 1.1, 'stroke-dasharray': '2.5 2' })
  ]);
}

function flower(x, y, petal, s = 1) {
  const g = el('g', { transform: `translate(${x} ${y}) scale(${s})` });
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    g.append(el('circle', { cx: r1(Math.cos(a) * 3.6), cy: r1(Math.sin(a) * 3.6), r: 2.8, fill: petal }));
  }
  g.append(el('circle', { r: 2.2, fill: INK.butter, stroke: INK.plum, 'stroke-width': 0.8 }));
  return g;
}

/** The creature is drawn at this size inside the 400 x 300 scene. */
export const CREATURE_SCALE = 1.4;

/** Perch spots on the branch for butterflies from earlier visits. */
export const PERCHES = [[44, 80], [92, 86], [140, 87], [188, 82], [232, 72]];

/** Builds the felt diorama and returns the layers the app animates. */
export function buildScene(svg) {
  svg.replaceChildren();
  const defs = el('defs', {}, [
    el('linearGradient', { id: 'nightSky', x1: 0, y1: 0, x2: 0, y2: 1 }, [
      el('stop', { offset: 0, 'stop-color': '#21102A' }),
      el('stop', { offset: 1, 'stop-color': '#4A2A52' })
    ]),
    el('radialGradient', { id: 'glow' }, [
      el('stop', { offset: 0, 'stop-color': INK.butter, 'stop-opacity': 0.9 }),
      el('stop', { offset: 1, 'stop-color': INK.butter, 'stop-opacity': 0 })
    ])
  ]);
  svg.append(defs);
  svg.append(el('rect', { class: 'day-only', width: 400, height: 300, fill: INK.sky }));
  svg.append(el('rect', { class: 'night-only', width: 400, height: 300, fill: 'url(#nightSky)' }));

  const stars = el('g', { class: 'night-only' });
  [[28, 28], [74, 54], [118, 22], [168, 46], [214, 18], [262, 40], [300, 104], [40, 128], [372, 134], [150, 120], [236, 120], [330, 18]]
    .forEach(([x, y], i) => stars.append(el('path', { class: 'twinkle', style: `animation-delay:${(i % 5) * -0.5}s`, d: sparkPath(x, y, i % 3 ? 3.5 : 5.5), fill: INK.butter })));
  svg.append(stars);

  svg.append(cloud(70, 44, 0.9), cloud(214, 30, 0.7));

  // The sun (and, at night, a golden moon). Tapping it is a secret.
  const sun = el('g', { transform: 'translate(345 52)' });
  const sunInner = el('g', { class: 'sun-inner' });
  const rays = el('g', { class: 'rays day-only' });
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    rays.append(el('line', { x1: r1(Math.cos(a) * 30), y1: r1(Math.sin(a) * 30), x2: r1(Math.cos(a) * 38), y2: r1(Math.sin(a) * 38), stroke: '#F2B53C', 'stroke-width': 5, 'stroke-linecap': 'round' }));
  }
  sunInner.append(
    rays,
    el('g', { class: 'day-only' }, [
      el('circle', { r: 25, fill: INK.butter, stroke: '#E3A93A', 'stroke-width': 2.2 }),
      el('circle', { r: 20, fill: 'none', stroke: STITCH, 'stroke-width': 1.4, 'stroke-dasharray': '3 3' }),
      el('path', { d: 'M-11 -3q3.5 -4.5 7 0M4 -3q3.5 -4.5 7 0', fill: 'none', stroke: INK.plum, 'stroke-width': 2, 'stroke-linecap': 'round' }),
      el('ellipse', { class: 'sun-blush', cx: -12, cy: 6, rx: 4.5, ry: 3, fill: INK.coral, opacity: 0.55 }),
      el('ellipse', { class: 'sun-blush', cx: 12, cy: 6, rx: 4.5, ry: 3, fill: INK.coral, opacity: 0.55 }),
      el('path', { d: 'M-4 6q4 4.5 8 0', fill: 'none', stroke: INK.plum, 'stroke-width': 2, 'stroke-linecap': 'round' })
    ]),
    el('g', { class: 'night-only' }, [
      el('circle', { r: 40, fill: 'url(#glow)', opacity: 0.45 }),
      el('path', { d: 'M1.2 -24A24 24 0 1 0 21.7 10.2A20 20 0 1 1 1.2 -24Z', fill: INK.butter, stroke: '#E3A93A', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
      el('path', { d: 'M-14 -4q3 3 6 0', fill: 'none', stroke: INK.plum, 'stroke-width': 2, 'stroke-linecap': 'round' }),
      el('ellipse', { cx: -13, cy: 5, rx: 3.6, ry: 2.4, fill: INK.coral, opacity: 0.6 }),
      el('path', { d: 'M-12 10q3 2.5 6 0', fill: 'none', stroke: INK.plum, 'stroke-width': 1.8, 'stroke-linecap': 'round' })
    ])
  );
  sun.append(sunInner);
  svg.append(sun);

  // Branch across the top: earlier butterflies perch here.
  const branch = el('g', { class: 'branch' }, [
    el('path', { d: 'M-12 88C60 80 120 98 180 90C214 86 240 76 266 64', fill: 'none', stroke: '#9A6B4F', 'stroke-width': 10, 'stroke-linecap': 'round' }),
    el('path', { d: 'M150 92C158 82 168 78 180 77', fill: 'none', stroke: '#9A6B4F', 'stroke-width': 5, 'stroke-linecap': 'round' }),
    el('path', { d: 'M-12 88C60 80 120 98 180 90C214 86 240 76 266 64', fill: 'none', stroke: '#C99A78', 'stroke-width': 1.6, 'stroke-dasharray': '5 4' })
  ]);
  [[26, 88, 150, 0.8, '#2F6B3F'], [70, 84, -40, 0.9, '#5E9E5B'], [118, 94, 140, 0.8, '#2F6B3F'], [178, 78, -60, 0.7, '#5E9E5B'], [212, 82, 120, 0.85, '#2F6B3F'], [262, 64, -30, 0.9, '#5E9E5B']]
    .forEach(([x, y, r, s, c]) => branch.append(branchLeaf(x, y, r, s, c)));
  svg.append(branch);
  const flockLayer = el('g', { class: 'flock' });
  svg.append(flockLayer);

  // Felt hills with stitched edges and tiny flowers.
  svg.append(
    el('path', { class: 'hill-back', d: 'M0 230C70 204 140 212 210 224C270 234 330 212 400 218L400 300L0 300Z' }),
    el('path', { class: 'hill-stitch', d: 'M0 236C70 210 140 218 210 230C270 240 330 218 400 224', fill: 'none', 'stroke-width': 1.6, 'stroke-dasharray': '5 4', opacity: 0.55 }),
    el('path', { class: 'hill-front', d: 'M0 262C80 244 160 250 230 258C300 266 350 252 400 256L400 300L0 300Z' }),
    el('path', { class: 'hill-stitch', d: 'M0 268C80 250 160 256 230 264C300 272 350 258 400 262', fill: 'none', 'stroke-width': 1.8, 'stroke-dasharray': '6 4', opacity: 0.7 })
  );
  [[34, 236, INK.coral], [84, 224, INK.cream], [322, 226, INK.coral], [366, 234, INK.cream], [300, 282, INK.butter], [56, 284, INK.coral], [374, 286, '#F6A6C1']]
    .forEach(([x, y, c]) => svg.append(flower(x, y, c, 0.9)));

  // The big leaf that cradles the egg.
  svg.append(el('g', { transform: 'translate(200 250)' }, [
    el('ellipse', { cx: 4, cy: 6, rx: 96, ry: 10, fill: INK.plum, opacity: 0.12 }),
    el('path', { class: 'leafy cradle', d: 'M-92 0C-56 -26 56 -28 100 -4C56 20 -56 22 -92 0Z', fill: '#A8D58F', stroke: '#5E9E5B', 'stroke-width': 2.2 }),
    el('path', { d: 'M-84 0C-24 -5 40 -6 94 -4M-40 -2l14 -10M0 -3l14 -11M40 -4l12 -10M-30 -1l12 9M10 -2l12 9M48 -3l10 8', fill: 'none', stroke: '#5E9E5B', 'stroke-width': 1.6, 'stroke-dasharray': '4 3', 'stroke-linecap': 'round' })
  ]));

  const creature = el('g', { id: 'creature', transform: `translate(200 250) scale(${CREATURE_SCALE})` });
  svg.append(creature);
  const fx = el('g', { class: 'fx' });
  svg.append(fx);

  const flies = el('g', { class: 'night-only' });
  [[60, 180], [120, 150], [300, 160], [350, 196], [250, 200], [30, 214], [180, 140]].forEach(([x, y], i) =>
    flies.append(el('g', { transform: `translate(${x} ${y})` }, el('g', { class: 'firefly', style: `animation-delay:${i * -0.9}s` }, [
      el('circle', { r: 7, fill: 'url(#glow)', opacity: 0.7 }),
      el('circle', { r: 1.8, fill: '#FFF2C4' })
    ]))));
  svg.append(flies);

  return { creature, fx, flock: flockLayer, sunInner };
}

/* -------------------------------------------------------------- creatures */

const EGG = 'M0 -80C24 -80 34 -46 34 -28C34 -9 19 0 0 0C-19 0 -34 -9 -34 -28C-34 -46 -24 -80 0 -80Z';
const EGG_BOTTOM = 'M-34 -28C-34 -9 -19 0 0 0C19 0 34 -9 34 -28L33 -45L26 -40L18 -48L8 -40L-2 -49L-12 -40L-22 -48L-33 -42Z';

export function makeEgg(genes, scarf) {
  const { body, second } = genes.colors;
  const g = el('g', { class: 'egg' });
  g.append(el('ellipse', { cx: 0, cy: 1, rx: 30, ry: 5, fill: INK.plum, opacity: 0.16 }));
  const wobble = el('g', { class: 'wobble' }, [
    feltShape(EGG, body, genes.pattern, second.base, { x: -34, y: -80, w: 68, h: 80 }, 'translate(0 -40) scale(.86) translate(0 40)', 2),
    el('ellipse', { cx: -13, cy: -58, rx: 5, ry: 9, fill: '#fff', opacity: 0.45, transform: 'rotate(-20 -13 -58)' })
  ]);
  if (scarf && scarf.length >= 2) wobble.append(makeScarf(scarf, -37, -36, 74, 11));
  g.append(wobble);
  return g;
}

export function makeCrack() {
  return el('path', { class: 'crack', d: 'M-33 -42L-22 -48L-12 -40L-2 -49L8 -40L18 -48L26 -40L33 -45', fill: 'none', stroke: INK.plum, 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
}

export function makeShellBottom(genes) {
  const { body, second } = genes.colors;
  return el('g', { class: 'shell' }, feltShape(EGG_BOTTOM, body, genes.pattern, second.base, { x: -34, y: -50, w: 68, h: 50 }, 'translate(0 -25) scale(.84) translate(0 25)', 1));
}

function shellHat(genes) {
  const { body } = genes.colors;
  return el('g', { class: 'hat', transform: 'translate(-1 -18) rotate(-16)' }, [
    el('path', { d: 'M-15 0C-14 -16 -6 -22 0 -22C6 -22 14 -16 15 0L10 -5L5 1L0 -5L-5 1L-10 -5Z', fill: body.base, stroke: body.shade, 'stroke-width': 2, 'stroke-linejoin': 'round' }),
    el('path', { d: 'M-9 -8C-8 -15 -3 -18 0 -18', fill: 'none', stroke: '#fff', 'stroke-width': 2, opacity: 0.5, 'stroke-linecap': 'round' })
  ]);
}

/**
 * The typillar: one round felt segment per word of the address, plus a head.
 * Returns the group and where its mouth is (for leaves).
 */
export function makeTypillar(genes, { hat = true, scarf = null, charms = null } = {}) {
  const has = (c) => Boolean(charms && charms.has(c));
  const { body, second, accent } = genes.colors;
  const n = genes.shown.length;
  const R = 19;
  const HR = 23;
  const D = 27;
  const tailExtra = genes.extra > 0 ? 18 : 0;
  const total = (n - 1) * D + D + 3;
  const x0 = -total / 2 + tailExtra / 2 - 4;
  const seg = (i) => ({ x: x0 + i * D, y: -(R + 6) + Math.sin(i * 1.1 + 0.6) * 3 });
  const head = { x: x0 + n * D + 3, y: -(HR + 10) };
  const g = el('g', { class: 'typillar' });
  g.append(el('ellipse', { cx: r1((x0 - tailExtra + head.x) / 2), cy: 1, rx: r1(total / 2 + 28 + tailExtra / 2), ry: 5, fill: INK.plum, opacity: 0.14 }));

  const legs = el('g');
  for (let i = 0; i < n; i++) {
    const p = seg(i);
    [-6, 6].forEach((dx, k) => legs.append(el('ellipse', { class: 'leg', style: `animation-delay:${((i * 2 + k) * -0.08).toFixed(2)}s`, cx: r1(p.x + dx), cy: -4, rx: 3.6, ry: 5, fill: body.shade })));
  }
  g.append(legs);

  if (genes.extra > 0) {
    const p = seg(0);
    const tx = r1(p.x - D * 0.8);
    g.append(el('g', { class: 'seg', style: 'animation-delay:.14s' }, [
      el('circle', { cx: tx, cy: -15, r: 13, fill: second.base, stroke: second.shade, 'stroke-width': 2 }),
      el('text', { x: tx, y: -11, 'text-anchor': 'middle', 'font-size': 10, class: 'stitch-text' }, `+${genes.extra}`)
    ]));
  }

  genes.shown.forEach((word, i) => {
    const p = seg(i);
    const felt = i % 2 ? second : body;
    const label = stitchWord(word, 7);
    const len = Array.from(label).length;
    const fs = len <= 3 ? 11.5 : len <= 5 ? 10 : 8.4;
    const ring = `M${r1(p.x - R)} ${r1(p.y)}a${R} ${R} 0 1 0 ${R * 2} 0a${R} ${R} 0 1 0 ${-R * 2} 0Z`;
    g.append(el('g', { class: 'seg', style: `animation-delay:${(i * -0.14).toFixed(2)}s` }, [
      feltShape(ring, felt, genes.pattern, accent.base, { x: p.x - R, y: p.y - R, w: R * 2, h: R * 2 }, `translate(${r1(p.x)} ${r1(p.y)}) scale(.8) translate(${r1(-p.x)} ${r1(-p.y)})`),
      el('text', { x: r1(p.x), y: r1(p.y + fs * 0.36), 'text-anchor': 'middle', 'font-size': fs, class: 'stitch-text' }, label)
    ]));
  });

  const headGroup = el('g', { transform: `translate(${r1(head.x)} ${r1(head.y)})` });
  const bob = el('g', { class: 'head-bob' }, [
    el('path', { d: 'M-7 -19C-10 -32 -17 -37 -22 -39M7 -20C9 -33 15 -38 21 -41', fill: 'none', stroke: INK.plum, 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
    el('circle', { cx: -22, cy: -39, r: 4.6, fill: accent.base, stroke: INK.plum, 'stroke-width': 1.5 }),
    el('circle', { cx: 21, cy: -41, r: 4.6, fill: accent.base, stroke: INK.plum, 'stroke-width': 1.5 }),
    el('circle', { r: HR, fill: body.base, stroke: body.shade, 'stroke-width': 2.4 }),
    el('circle', { r: HR - 4, fill: 'none', stroke: STITCH, 'stroke-width': 1.4, 'stroke-dasharray': '3 3' }),
    face()
  ]);
  if (scarf && scarf.length >= 2) bob.append(makeScarf(scarf, -20, 13, 34, 9, true));
  else if (has('scarf')) bob.append(makeScarf([accent.base, INK.cream, INK.coral], -20, 13, 34, 9, true));
  if (has('hat')) bob.append(el('g', { transform: 'translate(0 -19)' }, feltHat()));
  else if (hat && !has('crown')) bob.append(shellHat(genes));
  if (has('crown')) bob.append(el('g', { transform: `translate(0 ${has('hat') ? -37 : -21})` }, crownCharm()));
  if (has('lantern')) bob.append(el('g', { transform: 'translate(21 -37)' }, lanternCharm()));
  headGroup.append(bob);
  g.append(headGroup);
  return { group: g, mouth: { x: head.x + HR + 4, y: head.y + 10 } };
}

const POD = 'M0 -96C19 -96 27 -62 26 -42C25 -17 13 0 0 0C-13 0 -25 -17 -26 -42C-27 -62 -19 -96 0 -96Z';

export function makeCocoon(genes, { open = false } = {}) {
  const { body, second } = genes.colors;
  if (open) return makeOpenCocoon(genes);
  const id = nextId('pod');
  const wraps = el('g', { 'clip-path': `url(#${id})`, fill: 'none' });
  for (let k = 0; k < 8; k++) {
    const y = -94 + k * 13;
    wraps.append(el('path', {
      d: `M-32 ${y + 10}C-10 ${y} 10 ${y + 16} 32 ${y + 4}`,
      stroke: k % 2 ? second.base : INK.cream,
      'stroke-width': k % 2 ? 4.5 : 2,
      'stroke-dasharray': k % 2 ? null : '4 3'
    }));
  }
  return el('g', { class: 'cocoon' }, [
    el('ellipse', { cx: 0, cy: 1, rx: 24, ry: 4.5, fill: INK.plum, opacity: 0.16 }),
    el('g', { class: 'sway' }, [
      el('defs', {}, el('clipPath', { id }, el('path', { d: POD }))),
      el('path', { d: POD, fill: body.base, stroke: body.shade, 'stroke-width': 2.5 }),
      wraps,
      el('path', { d: POD, fill: 'none', stroke: STITCH, 'stroke-width': 1.4, 'stroke-dasharray': '3 3', transform: 'translate(0 -48) scale(.86) translate(0 48)' }),
      el('path', { d: 'M-10 -64q3.5 3.5 7 0M3 -64q3.5 3.5 7 0', fill: 'none', stroke: INK.plum, 'stroke-width': 2, 'stroke-linecap': 'round' }),
      el('ellipse', { cx: -12, cy: -56, rx: 3.8, ry: 2.4, fill: INK.coral, opacity: 0.65 }),
      el('ellipse', { cx: 12, cy: -56, rx: 3.8, ry: 2.4, fill: INK.coral, opacity: 0.65 })
    ]),
    el('g', { class: 'zzz', fill: INK.plum, 'font-weight': 800 }, [
      el('text', { x: 24, y: -90, 'font-size': 13 }, 'z'),
      el('text', { x: 34, y: -104, 'font-size': 10 }, 'z')
    ])
  ]);
}

/** The empty cocoon left behind: two halves leaning apart. */
function makeOpenCocoon(genes) {
  const { body, second } = genes.colors;
  const g = el('g', { class: 'cocoon open' }, el('ellipse', { cx: 0, cy: 1, rx: 30, ry: 4.5, fill: INK.plum, opacity: 0.16 }));
  for (const side of [-1, 1]) {
    const id = nextId('half');
    const half = el('g', { transform: `rotate(${side * 16})` }, [
      el('defs', {}, el('clipPath', { id }, el('rect', { x: side < 0 ? -40 : 0, y: -64, width: 40, height: 66 }))),
      el('g', { 'clip-path': `url(#${id})` }, [
        el('path', { d: POD, fill: body.base, stroke: body.shade, 'stroke-width': 2.5, transform: 'translate(0 30)' }),
        el('path', { d: 'M-32 -30C-10 -40 10 -24 32 -36M-32 -4C-10 -14 10 2 32 -10', fill: 'none', stroke: second.base, 'stroke-width': 4.5 })
      ])
    ]);
    g.append(half);
  }
  g.append(el('path', { d: 'M-6 -40l3 -8l3 8M8 -46l2 -6l2 6', fill: 'none', stroke: INK.butter, 'stroke-width': 2, 'stroke-linecap': 'round' }));
  return g;
}

const FORE = 'M2 -5C10 -36 44 -52 60 -36C72 -24 58 -6 4 0Z';
const HIND = 'M3 2C28 0 48 14 42 33C36 50 14 44 3 12Z';
const HIND_TAIL = 'M3 2C26 0 44 10 42 28C41 36 37 40 33 42L37 60C31 58 27 51 27 45C17 47 8 36 3 12Z';

/** A butterfly whose wings come from the same address as its typillar. Origin = body centre. */
export function makeButterfly(genes, { golden = false, scarf = null, charms = null } = {}) {
  const has = (c) => Boolean(charms && charms.has(c));
  const { body, second, accent } = genes.colors;
  const { fore, hind, tail, eyespots } = genes.wings;
  const stitch = golden ? '#F2C14E' : 'rgba(255,246,229,.92)';
  const g = el('g', { class: golden ? 'butterfly golden' : 'butterfly' });
  for (const side of [1, -1]) {
    const outer = el('g', { transform: side < 0 ? 'scale(-1 1)' : null });
    const wing = el('g', { class: 'wing' });
    const hindPart = el('g', { transform: `scale(${r1(hind * 100) / 100})` }, feltShape(tail ? HIND_TAIL : HIND, second, genes.pattern, accent.base, { x: 0, y: 0, w: 46, h: 60 }, 'scale(.78)', 2, stitch));
    if (eyespots) {
      hindPart.append(
        el('circle', { cx: 25, cy: 22, r: 7, fill: INK.cream, stroke: INK.plum, 'stroke-width': 1 }),
        el('circle', { cx: 25, cy: 22, r: 4.2, fill: accent.base }),
        el('circle', { cx: 25.6, cy: 22.6, r: 2, fill: INK.plum })
      );
    }
    const forePart = el('g', { transform: `scale(${r1(fore * 100) / 100})` }, feltShape(FORE, body, genes.pattern, accent.base, { x: 0, y: -52, w: 70, h: 52 }, 'scale(.78)', 2, stitch));
    wing.append(hindPart, forePart);
    outer.append(wing);
    g.append(outer);
  }
  g.append(
    el('path', { d: 'M-2 -21C-6 -32 -11 -36 -16 -37M2 -21C6 -32 11 -36 16 -37', fill: 'none', stroke: INK.plum, 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
    el('circle', { cx: -16, cy: -37, r: 2.8, fill: accent.base, stroke: INK.plum, 'stroke-width': 1 }),
    el('circle', { cx: 16, cy: -37, r: 2.8, fill: accent.base, stroke: INK.plum, 'stroke-width': 1 }),
    el('ellipse', { cx: 0, cy: 6, rx: 6, ry: 18, fill: body.shade, stroke: INK.plum, 'stroke-width': 1.3 }),
    el('path', { d: 'M-4 1h8M-4.6 7h9.2M-4 13h8', stroke: 'rgba(255,246,229,.75)', 'stroke-width': 1.3, 'stroke-dasharray': '2 2' }),
    el('circle', { cx: 0, cy: -13, r: 9.5, fill: body.base, stroke: body.shade, 'stroke-width': 1.6 }),
    face({ eyes: [-3.4, 3.4], eyeY: -14, eyeRx: 2.7, eyeRy: 3.1, pupil: 1.7, cheeks: [[-6, -9], [6, -9]], cheek: [2, 1.4], mouth: 'M-1.6 -9.4q1.6 1.8 3.2 0', line: 1.1 })
  );
  if (scarf && scarf.length >= 2) g.append(makeScarf(scarf, -8, -5.5, 16, 5, false));
  else if (has('scarf')) g.append(makeScarf([accent.base, INK.cream, INK.coral], -8, -5.5, 16, 5, false));
  if (has('hat')) g.append(el('g', { transform: 'translate(0 -21) scale(.55)' }, feltHat()));
  if (has('crown')) g.append(el('g', { transform: `translate(0 ${has('hat') ? -30 : -21}) scale(.55)` }, crownCharm()));
  if (has('lantern')) g.append(el('g', { transform: 'translate(0 24) scale(.8)' }, lanternCharm()));
  if (golden) {
    [[-44, -44, 4], [46, -40, 3], [-34, 40, 3], [40, 44, 4]].forEach(([x, y, r]) => g.append(el('path', { class: 'twinkle', d: sparkPath(x, y, r), fill: INK.butter, stroke: '#C9962D', 'stroke-width': 0.6 })));
  }
  return g;
}

/* Charms won in the mini games. Each is drawn at its own origin. */
function feltHat() {
  return el('g', { class: 'charm' }, [
    el('path', { d: 'M-10 -1V-13Q-10 -18 -5 -18H5Q10 -18 10 -13V-1Z', fill: INK.plum, stroke: '#24132A', 'stroke-width': 1.4 }),
    el('rect', { x: -10, y: -7, width: 20, height: 4, fill: INK.coral }),
    el('ellipse', { rx: 17, ry: 4.2, fill: INK.plum, stroke: '#24132A', 'stroke-width': 1.4 }),
    el('circle', { cx: 6, cy: -5, r: 2.6, fill: INK.butter, stroke: INK.plum, 'stroke-width': 0.8 })
  ]);
}

function crownCharm() {
  return el('g', { class: 'charm' }, [
    el('path', { d: 'M-11 0L-12 -12L-5 -6L0 -15L5 -6L12 -12L11 0Z', fill: INK.butter, stroke: '#B8892A', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
    el('circle', { cx: -12, cy: -12, r: 1.9, fill: INK.coral }),
    el('circle', { cx: 0, cy: -15, r: 1.9, fill: INK.coral }),
    el('circle', { cx: 12, cy: -12, r: 1.9, fill: INK.coral })
  ]);
}

function lanternCharm() {
  return el('g', { class: 'charm' }, [
    el('path', { d: 'M0 0V7', stroke: INK.plum, 'stroke-width': 1.4 }),
    el('circle', { cy: 15, r: 11, fill: INK.butter, opacity: 0.35 }),
    el('rect', { x: -6, y: 7, width: 12, height: 15, rx: 5, fill: INK.coral, stroke: INK.plum, 'stroke-width': 1.4 }),
    el('path', { d: 'M-6 11H6M-6 18H6', stroke: INK.butter, 'stroke-width': 1.2 }),
    el('rect', { x: -4, y: 5, width: 8, height: 3, fill: INK.plum })
  ]);
}

/** A standalone butterfly SVG (perch, card, PNG export, home page). */
export function butterflySvg(genes, opts = {}) {
  const size = opts.size || 150;
  return el('svg', { viewBox: '-84 -64 168 134', width: size, height: Math.round((size * 134) / 168), 'aria-hidden': 'true', focusable: 'false' }, makeButterfly(genes, opts));
}

export function makeLeafSnack() {
  return el('g', { class: 'snack' }, [
    el('path', { d: 'M0 0C5 -11 20 -14 30 -2C20 10 6 10 0 0Z', fill: '#6DB06A', stroke: INK.leaf, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
    el('path', { d: 'M2 -1C10 -3 20 -4 27 -2', fill: 'none', stroke: INK.cream, 'stroke-width': 1.2, 'stroke-dasharray': '2.5 2' }),
    el('path', { d: 'M0 0l-5 4', stroke: INK.leaf, 'stroke-width': 2, 'stroke-linecap': 'round' })
  ]);
}

export function makeHeart(x, y, color = INK.coral) {
  return el('g', { transform: `translate(${r1(x)} ${r1(y)})` }, el('path', { class: 'fx-heart', d: heartPath(0, 0, 5), fill: color, stroke: INK.plum, 'stroke-width': 0.8 }));
}

export function makeSpark(x, y, color = INK.butter) {
  return el('g', { transform: `translate(${r1(x)} ${r1(y)})` }, el('path', { class: 'fx-spark', d: sparkPath(0, 0, 6), fill: color, stroke: INK.plum, 'stroke-width': 0.7 }));
}

/** Small speech bubble. Text goes in as a text node. */
export function makeBubble(x, y, text) {
  const w = Math.max(34, Array.from(text).length * 7 + 18);
  return el('g', { transform: `translate(${r1(x)} ${r1(y)})` }, el('g', { class: 'bubble' }, [
    el('path', { d: `M${-w / 2} -26h${w}a8 8 0 0 1 8 8v8a8 8 0 0 1 -8 8h${-w / 2 + 8}l-8 8l-2 -8h${-w / 2 + 2}a8 8 0 0 1 -8 -8v-8a8 8 0 0 1 8 -8Z`, fill: '#FFFDF7', stroke: INK.plum, 'stroke-width': 1.6 }),
    el('text', { x: 4, y: -10, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 800, fill: INK.plum }, text)
  ]));
}
