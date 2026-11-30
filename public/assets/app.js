// app.js: the nursery on the 404 page. The page already explains itself without this file;
// this adds the creature, the way back, sound, languages and the secret.
import { genesFor } from './seed.js';
import { suggestRoute } from './match.js';
import { STRINGS, LANGS, detectLang, fill, listWords } from './i18n.js';
import * as art from './art.js';
import * as sound from './sound.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const calm = () => motion.matches;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const STORE_KEY = 'typillar-nursery:v1';
const GROWTH = [0.62, 0.74, 0.87, 1];

function readStore() {
  try {
    const data = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

function writeStore(data) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch {
    /* private mode or full storage: the nursery simply forgets */
  }
}

function clip(text, max) {
  const chars = Array.from(String(text));
  return chars.length > max ? chars.slice(0, max - 1).join('') + '…' : chars.join('');
}

const store = readStore();
const genes = genesFor(location.pathname);
const shortPath = clip(genes.path, 64);
const flock = (Array.isArray(store.flock) ? store.flock : [])
  .filter((b) => b && typeof b.path === 'string' && b.path.length < 600)
  .slice(-24);
const earlier = flock.filter((b) => genesFor(b.path).key !== genes.key);
const seenBefore = flock.length > earlier.length;
const scarf = earlier.length >= 2 ? earlier.slice(-5).map((b) => genesFor(b.path).colors.body.base) : null;
const suggestion = suggestRoute(location.pathname);

const state = { lang: 'en', stage: 'egg', fed: 0, busy: false, night: false, golden: false, sunTaps: 0, status: null, finishedAt: 0, charms: new Set(), gamesOn: false };

/** Mini games: each win gives the creature a charm. Loaded only when opened. */
const GAMES = [
  { id: 'maze', charm: 'hat', icon: 'M4 4h16v16H4zM9 4v6M4 14h6M14 9v11M14 14h6' },
  { id: 'letters', charm: 'scarf', icon: 'M5 19 9 5l4 14M6.5 14h5M15 19c0-6 2-9 5-10-1 4-2 7-5 10z' },
  { id: 'wings', charm: 'crown', icon: 'M12 6v13M12 9C9 3 3 4 4 9s5 4 8 1M12 9c3-6 9-5 8 0s-5 4-8 1' },
  { id: 'song', charm: 'lantern', icon: 'M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM12 9.5C10 6 12 3 12 3s2 3 0 6.5M14.5 12c3.5-2 6.5 0 6.5 0s-3 2-6.5 0M12 14.5c2 3.5 0 6.5 0 6.5s-2-3 0-6.5M9.5 12C6 14 3 12 3 12s3-2 6.5 0' }
];
const ICONS = {
  egg: 'M12 3C8.5 3 5.5 9 5.5 14a6.5 6.5 0 0 0 13 0C18.5 9 15.5 3 12 3z',
  leaf: 'M5 19C5 10 11 5 20 4c0 9-5 15-15 15zM5 19l7-7',
  save: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  wait: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18'
};
let gamesModule = null;
let scene = null;
let props = null;
let current = null;
let mouth = { x: 40, y: -30 };

const T = (key) => STRINGS[state.lang][key] ?? STRINGS.en[key];
const say = (key, values) => fill(T(key), values);

/* ------------------------------------------------------------ text */

function setStatus(parts) {
  state.status = parts;
  $('status').textContent = parts.map(([key, values]) => say(key, values)).join(' ');
}

function svgIcon(d, cls = 'ico') {
  return art.el('svg', { viewBox: '0 0 24 24', class: cls, 'aria-hidden': 'true', focusable: 'false' },
    art.el('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
}

function renderAction() {
  const act = $('act');
  let label = T('act-wait');
  let icon = ICONS.wait;
  let left = null;
  if (state.stage === 'egg') [label, icon] = [T('act-hatch'), ICONS.egg];
  if (state.stage === 'larva') [label, icon, left] = [T('act-feed'), ICONS.leaf, 3 - state.fed];
  if (state.stage === 'done') [label, icon] = [T('act-save'), ICONS.save];
  const kids = [svgIcon(icon), document.createTextNode(label)];
  if (left !== null) {
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = String(left);
    const hidden = document.createElement('span');
    hidden.className = 'visually-hidden';
    hidden.textContent = ` (${say('left', { n: left })})`;
    kids.push(badge, hidden);
  }
  act.replaceChildren(...kids);
  act.setAttribute('aria-disabled', String(['cocoon', 'butterfly'].includes(state.stage)));
}

function renderNote() {
  const colors = T('colors');
  const { body, second, accent } = genes.colors;
  const values = {
    c1: colors[body.id], c2: colors[second.id], c3: colors[accent.id],
    pattern: T('patterns')[genes.pattern], path: shortPath, name: genes.nickname,
    species: genes.species, latin: genes.latin, tail: genes.wings.tail ? T('tail') : ''
  };
  let text;
  if (state.stage === 'egg') {
    text = say('note-egg', values) + (scarf ? say('note-scarf', { n: earlier.length }) : '');
  } else if (state.stage === 'larva') {
    let words = listWords(genes.shown.map((w) => `“${clip(w, 30)}”`), state.lang);
    if (genes.extra) words += ', ' + say('more', { n: genes.extra });
    const segs = genes.shown.length === 1 ? T('segs-1') : say('segs-n', { n: genes.shown.length });
    text = say('note-larva', { ...values, segs, words });
  } else if (state.stage === 'cocoon') {
    text = say('note-cocoon', values);
  } else {
    text = say('note-butterfly', values);
  }
  $('note').textContent = text;
}

function formatDate() {
  const locale = { en: 'en-GB', hi: 'hi-IN', es: 'es-ES' }[state.lang];
  try {
    return new Date(state.finishedAt || Date.now()).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return new Date().toDateString();
  }
}

function renderCard() {
  if (state.stage !== 'done') return;
  const card = $('card');
  card.hidden = false;
  card.classList.toggle('golden', state.golden);
  $('card-line').textContent = say('card-line', { path: shortPath, species: genes.species });
  $('card-latin').textContent = genes.latin;
  $('card-meta').textContent = state.golden ? T('card-golden') : say('card-meta', { date: formatDate() });
}

function speakerIcon(on) {
  return art.el('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, [
    art.el('path', { d: 'M3 9h4l5-4v14l-5-4H3z', fill: 'currentColor' }),
    art.el('path', {
      d: on ? 'M16 9a4 4 0 0 1 0 6M18.6 6.4a8 8 0 0 1 0 11.2' : 'M16 9.5l5 5M21 9.5l-5 5',
      fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round'
    })
  ]);
}

function renderSound() {
  const on = sound.isOn();
  $('sound').setAttribute('aria-pressed', String(on));
  $('sound-icon').replaceChildren(speakerIcon(on));
  $('sound-label').textContent = T('sound');
  $('sound-state').textContent = T(on ? 'sound-on' : 'sound-off');
}

function renderSuggest() {
  if (!suggestion) return;
  const link = $('suggest-link');
  link.href = suggestion.path;
  link.textContent = suggestion.path === '/' ? T('home-word') : suggestion.path.replace(/\/$/, '');
  $('suggest').hidden = false;
}

function renderGames() {
  if (!state.gamesOn) return;
  $('game-grid').replaceChildren(...GAMES.map((game) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'game-card';
    card.dataset.game = game.id;
    card.dataset.won = String(state.charms.has(game.charm));
    const name = document.createElement('span');
    name.className = 'game-name';
    name.textContent = T(`g-${game.id}`);
    const sub = document.createElement('span');
    sub.className = 'game-sub';
    sub.textContent = say(state.charms.has(game.charm) ? 'won' : 'wins', { charm: T(`charm-${game.charm}`) });
    card.append(svgIcon(game.icon, 'game-ico'), name, sub);
    card.addEventListener('click', () => openGame(game.id, card));
    return card;
  }));
  $('games').hidden = false;
}

async function openGame(id, card) {
  try {
    gamesModule = gamesModule || (await import('/assets/games.js'));
    gamesModule.openGame(id, { genes, T, say, sound, calm, onWin }, card);
  } catch {
    /* offline before the game file was cached: the nursery still works */
  }
}

function onWin(id, charm) {
  const isNew = !state.charms.has(charm);
  state.charms.add(charm);
  const card = $('game-grid').querySelector(`[data-game="${id}"]`);
  if (card) {
    card.dataset.won = 'true';
    card.querySelector('.game-sub').textContent = say('won', { charm: T(`charm-${charm}`) });
  }
  if (!isNew) return;
  setStatus([['charm-won', { charm: T(`charm-${charm}`) }]]);
  if (state.stage === 'larva') {
    const typillar = art.makeTypillar(genes, { hat: true, scarf, charms: state.charms });
    mouth = typillar.mouth;
    setCreature(typillar.group, GROWTH[state.fed]);
    squish();
  } else if (state.stage === 'done') {
    $('card-art').replaceChildren(art.butterflySvg(genes, { golden: state.golden, scarf, charms: state.charms, size: 150 }));
    $('perch').querySelector('.perched')?.replaceChildren(art.butterflySvg(genes, { golden: state.golden, scarf, charms: state.charms, size: 70 }));
  }
}

function applyLang(lang) {
  state.lang = LANGS.includes(lang) ? lang : 'en';
  root.lang = state.lang;
  document.title = T('doc-title');
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = T(node.dataset.i18n);
  });
  document.querySelectorAll('[data-lang]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.lang === state.lang)));
  $('lang-group').setAttribute('aria-label', T('langs'));
  $('sun').setAttribute('aria-label', T(state.night ? 'moon' : 'sun'));
  renderSound();
  renderSuggest();
  renderAction();
  renderNote();
  renderCard();
  renderGames();
  if (state.status) setStatus(state.status);
}

/* ----------------------------------------------------------- scene */

function setCreature(node, scale, entrance = '') {
  const grow = art.el('g', { class: 'grow' });
  grow.style.transform = `scale(${scale})`;
  const squishy = art.el('g', { class: 'squishy' });
  const enter = art.el('g', { class: entrance && !calm() ? entrance : null });
  enter.append(node);
  squishy.append(enter);
  grow.append(squishy);
  scene.creature.querySelector('.grow')?.remove();
  scene.creature.append(grow);
  current = { node, grow, squishy };
}

function squish() {
  if (calm() || !current) return;
  current.squishy.classList.remove('squish');
  void current.squishy.getBoundingClientRect();
  current.squishy.classList.add('squish');
}

function fx(node, life = 1800) {
  if (calm()) return;
  scene.fx.append(node);
  setTimeout(() => node.remove(), life);
}

function bubble(text) {
  let box = { x: -30, y: -90, width: 60 };
  try {
    box = current.grow.getBBox();
  } catch {
    /* not rendered yet: use a default spot */
  }
  const scale = (parseFloat(current.grow.style.transform.replace(/[^\d.]/g, '')) || 1) * art.CREATURE_SCALE;
  fx(art.makeBubble(200 + (box.x + box.width * 0.75) * scale, Math.max(34, 250 + box.y * scale - 4), text), 1400);
}

/** The creature's eyes follow the pointer around the stage. */
function lookAt(event) {
  if (calm()) return;
  const rect = $('scene').getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 400;
  const y = ((event.clientY - rect.top) / rect.height) * 300;
  scene.creature.querySelectorAll('.pupil').forEach((pupil) => {
    const reach = Number(pupil.dataset.reach) || 1.5;
    const dx = Math.max(-1, Math.min(1, (x - 200) / 90)) * reach;
    const dy = Math.max(-1, Math.min(1, (y - 190) / 90)) * reach;
    pupil.setAttribute('transform', `translate(${dx.toFixed(2)} ${dy.toFixed(2)})`);
  });
}

function renderFlock() {
  scene.flock.replaceChildren();
  const birds = flock.slice(-art.PERCHES.length);
  birds.forEach((bird, i) => {
    const [x, y] = art.PERCHES[i];
    const hop = art.el('g', { class: 'visitor hop', style: `animation-delay:${(0.4 + i * 0.18).toFixed(2)}s` }, art.makeButterfly(genesFor(bird.path), { golden: Boolean(bird.golden) }));
    scene.flock.append(art.el('g', { transform: `translate(${x} ${y - 9}) scale(.3)` }, hop));
  });
  if (flock.length > birds.length) {
    scene.flock.append(art.el('g', { transform: 'translate(262 54)' }, [
      art.el('circle', { r: 11, fill: '#FFFDF7', stroke: art.INK.plum, 'stroke-width': 1.4 }),
      art.el('text', { y: 3.5, 'text-anchor': 'middle', 'font-size': 9, class: 'stitch-text' }, `+${flock.length - birds.length}`)
    ]));
  }
}

function greet() {
  const parts = [];
  if (seenBefore) parts.push(['st-same', { path: shortPath }]);
  else if (earlier.length === 1) parts.push(['st-greet-1', { path: clip(genesFor(earlier[0].path).path, 40) }]);
  else if (earlier.length > 1) parts.push(['st-greet-many', { n: earlier.length }]);
  if (scarf) parts.push(['st-gift']);
  if (parts.length) setStatus(parts);
  const count = Math.min(flock.length, art.PERCHES.length);
  for (let i = 0; i < count; i++) {
    const [x, y] = art.PERCHES[i];
    setTimeout(() => fx(art.makeHeart(x, y - 20)), 900 + i * 260);
  }
}

function setupScene() {
  scene = art.buildScene($('scene'));
  props = art.el('g', { class: 'props' });
  scene.creature.append(props);
  setCreature(art.makeEgg(genes, scarf), 1);
  renderFlock();
}

/* ------------------------------------------------------- life cycle */

/** The letters of the wrong address burst out of the egg like felt confetti. */
function spillLetters() {
  if (calm()) return;
  const letters = Array.from(genes.path.replace(/\//g, '')).filter((ch) => ch.trim()).slice(0, 18);
  const felts = [genes.colors.body.base, genes.colors.second.base, genes.colors.accent.base, art.INK.cream];
  letters.forEach((ch, i) => {
    const spread = letters.length > 1 ? i / (letters.length - 1) - 0.5 : 0;
    const angle = -Math.PI / 2 + spread * 2.6;
    const dist = 80 + ((i * 37) % 50);
    const style = [
      `--dx:${(Math.cos(angle) * dist).toFixed(1)}px`,
      `--dy:${(Math.sin(angle) * dist).toFixed(1)}px`,
      `--r:${(((i * 53) % 90) - 45).toFixed(0)}deg`,
      `animation-delay:${(i * 0.025).toFixed(3)}s`,
      `fill:${felts[i % felts.length]}`
    ].join(';');
    fx(art.el('text', { x: 200, y: 200, 'text-anchor': 'middle', 'font-size': 17, class: 'spill', style }, ch), 1900);
  });
}

async function hatch() {
  state.busy = true;
  sound.tune(genes.melody.slice(0, 3), 0.12);
  if (!calm()) {
    current.node.classList.add('cracking');
    current.node.querySelector('.wobble')?.append(art.makeCrack());
    await wait(750);
    spillLetters();
  }
  const typillar = art.makeTypillar(genes, { hat: true, scarf, charms: state.charms });
  mouth = typillar.mouth;
  setCreature(typillar.group, GROWTH[0], 'pop-in');
  props.replaceChildren(art.el('g', { transform: 'translate(-112 6) scale(.5)' }, art.makeShellBottom(genes)));
  state.stage = 'larva';
  state.fed = 0;
  state.busy = false;
  renderAction();
  renderNote();
  setStatus([['st-hatched', { name: genes.nickname }]]);
  state.gamesOn = true;
  renderGames();
}

async function feed() {
  state.busy = true;
  const bite = state.fed + 1;
  sound.blip(genes.melody[2 + bite]);
  if (!calm()) {
    const scale = GROWTH[state.fed];
    const snack = art.makeLeafSnack();
    const holder = art.el('g', { transform: `translate(${(mouth.x * scale).toFixed(1)} ${(mouth.y * scale).toFixed(1)})` }, snack);
    scene.creature.append(holder);
    snack.classList.add('drop');
    await wait(560);
    snack.classList.add('munch');
    const k = scale * art.CREATURE_SCALE;
    for (let i = 0; i < 3; i++) fx(art.makeSpark(200 + mouth.x * k + 8 + i * 8, 250 + mouth.y * k - 12 - i * 7, '#6DB06A'), 900);
    await wait(420);
    holder.remove();
  }
  state.fed = bite;
  current.grow.style.transform = `scale(${GROWTH[bite]})`;
  squish();
  setStatus([[`st-fed${bite}`]]);
  if (bite < 3) {
    state.busy = false;
    renderAction();
    return;
  }
  await metamorphosis();
}

async function metamorphosis() {
  state.stage = 'cocoon';
  renderAction();
  await wait(calm() ? 700 : 1100);
  sound.hum(genes.melody[0]);
  props.replaceChildren();
  setCreature(art.makeCocoon(genes), 1, 'pop-in');
  renderNote();
  setStatus([['st-cocoon']]);
  await wait(calm() ? 1300 : 2100);

  state.golden = state.night;
  state.stage = 'butterfly';
  setCreature(art.el('g', { transform: 'translate(0 -86)' }, art.makeButterfly(genes, { golden: state.golden, scarf, charms: state.charms })), 1, 'pop-in');
  renderNote();
  sound.tune(genes.melody, 0.16);
  await wait(calm() ? 400 : 1200);
  await flyHome();
  finish();
}

function inView(node) {
  const r = node.getBoundingClientRect();
  return r.top >= 0 && r.bottom <= window.innerHeight;
}

async function flyHome() {
  const perch = $('perch');
  perch.querySelector('.perched')?.remove();
  const perched = document.createElement('span');
  perched.className = 'perched';
  perched.setAttribute('aria-hidden', 'true');
  perched.append(art.butterflySvg(genes, { golden: state.golden, scarf, charms: state.charms, size: 70 }));

  if (calm() || typeof document.body.animate !== 'function') {
    perch.append(perched);
    setCreature(art.makeCocoon(genes, { open: true }), 0.75);
    return;
  }

  perched.style.visibility = 'hidden';
  perch.append(perched);
  if (!inView(perch)) {
    perch.scrollIntoView({ behavior: 'smooth', block: 'center' });
    await wait(750);
  }
  const from = current.node.getBoundingClientRect();
  const to = perched.getBoundingClientRect();
  const flyer = document.createElement('div');
  flyer.className = 'flyer';
  flyer.setAttribute('aria-hidden', 'true');
  flyer.style.width = `${to.width}px`;
  flyer.style.height = `${to.height}px`;
  flyer.append(art.butterflySvg(genes, { golden: state.golden, scarf, charms: state.charms, size: 70 }));
  document.body.append(flyer);
  setCreature(art.makeCocoon(genes, { open: true }), 0.75);

  const startX = from.left + from.width / 2 - to.width / 2;
  const startY = Math.min(window.innerHeight - to.height, Math.max(0, from.top + from.height / 2 - to.height / 2));
  const startScale = Math.max(0.7, Math.min(1.8, from.width / to.width));
  const frames = [];
  for (let i = 0; i <= 14; i++) {
    const p = i / 14;
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const x = startX + (to.left - startX) * e + Math.sin(p * Math.PI * 2) * 48 * (1 - p);
    const y = startY + (to.top - startY) * e - Math.sin(p * Math.PI) * 110;
    const s = startScale + (1 - startScale) * e;
    frames.push({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(Math.sin(p * Math.PI * 3) * 14).toFixed(1)}deg) scale(${s.toFixed(3)})` });
  }
  try {
    await flyer.animate(frames, { duration: 2100, easing: 'linear', fill: 'forwards' }).finished;
  } catch {
    /* animation cancelled: just land */
  }
  perched.style.visibility = '';
  flyer.remove();
}

function finish() {
  state.stage = 'done';
  state.busy = false;
  state.finishedAt = Date.now();
  $('card-art').replaceChildren(art.butterflySvg(genes, { golden: state.golden, scarf, charms: state.charms, size: 150 }));
  renderAction();
  renderNote();
  renderCard();
  setStatus([['st-flown', { path: shortPath, species: genes.species }]]);
  const rest = flock.filter((b) => genesFor(b.path).key !== genes.key);
  rest.push({ path: genes.path, golden: state.golden, at: state.finishedAt });
  store.flock = rest.slice(-24);
  writeStore(store);
  if (!calm()) {
    setTimeout(() => {
      if (!inView($('card'))) $('card').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 1500);
  }
}

/* ------------------------------------------------------- the picture */

function svgImage(svg) {
  return new Promise((resolve, reject) => {
    const xml = new XMLSerializer().serializeToString(svg);
    const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('svg image failed'));
    };
    img.src = url;
  });
}

function wrapText(c, text, max) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const test = line ? `${line} ${word}` : word;
    if (c.measureText(test).width <= max) {
      line = test;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    for (const ch of Array.from(word)) {
      if (c.measureText(line + ch).width > max) {
        lines.push(line);
        line = ch;
      } else line += ch;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

async function savePicture() {
  try {
    const size = 1080;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const c = canvas.getContext('2d');
    const gold = state.golden;
    const ink = gold ? '#FFF6E5' : '#3B2340';
    c.fillStyle = gold ? '#2B1830' : '#FFF6E5';
    c.fillRect(0, 0, size, size);
    roundRect(c, 56, 56, size - 112, size - 112, 56);
    c.fillStyle = gold ? '#3B2340' : '#FFFCF5';
    c.fill();
    c.setLineDash([18, 12]);
    c.lineWidth = 5;
    c.strokeStyle = gold ? 'rgba(255,209,102,.8)' : 'rgba(59,35,64,.35)';
    roundRect(c, 82, 82, size - 164, size - 164, 36);
    c.stroke();
    c.setLineDash([]);
    const img = await svgImage(art.butterflySvg(genes, { golden: gold, scarf, charms: state.charms, size: 560 }));
    c.drawImage(img, (size - 560) / 2, 150, 560, Math.round((560 * 134) / 168));
    const font = getComputedStyle(document.body).fontFamily;
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.font = `800 30px ${font}`;
    c.fillText(T('brand'), size / 2, 138);
    c.font = `800 44px ${font}`;
    const lines = wrapText(c, say('card-line', { path: shortPath, species: genes.species }), size - 240).slice(0, 3);
    lines.forEach((line, i) => c.fillText(line, size / 2, 680 + i * 54));
    const y = 680 + lines.length * 54 + 22;
    c.font = `italic 32px ${font}`;
    c.fillText(genes.latin, size / 2, y);
    c.font = `600 26px ${font}`;
    c.fillText(gold ? T('card-golden') : say('card-meta', { date: formatDate() }), size / 2, y + 48);
    const blob = await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no blob'))), 'image/png'));
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `typillar-${genes.key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'butterfly'}.png`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setStatus([['st-saved']]);
  } catch {
    setStatus([['st-save-failed']]);
  }
}

/* ------------------------------------------------------- the secret */

function setNight(on) {
  state.night = on;
  root.classList.toggle('night', on);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', on ? '#2B1830' : '#FFF6E5');
  $('sun').setAttribute('aria-label', T(on ? 'moon' : 'sun'));
  if (on) {
    sound.sparkle();
    for (let i = 0; i < 8; i++) setTimeout(() => fx(art.makeSpark(40 + Math.random() * 320, 40 + Math.random() * 200)), i * 90);
  } else {
    sound.tune([72, 76, 79], 0.1, 0.35);
  }
  setStatus([[on ? 'st-night-on' : 'st-night-off']]);
}

let sunTimer = 0;
function tickleSun() {
  state.sunTaps += 1;
  clearTimeout(sunTimer);
  sunTimer = setTimeout(() => (state.sunTaps = 0), 4000);
  sound.blip(81 + state.sunTaps * 4);
  if (!calm()) {
    scene.sunInner.classList.remove('squish');
    void scene.sunInner.getBoundingClientRect();
    scene.sunInner.classList.add('squish');
  }
  document.querySelectorAll('.sun-blush').forEach((cheek) => cheek.setAttribute('opacity', String(Math.min(1, 0.55 + state.sunTaps * 0.2))));
  if (state.sunTaps >= 3) {
    state.sunTaps = 0;
    setNight(!state.night);
  } else if (!state.night) {
    setStatus([[`st-sun-${state.sunTaps}`]]);
  }
}

/* ------------------------------------------------------------ wiring */

function poke(event) {
  if (state.busy || !current || !event.target.closest('#creature')) return;
  squish();
  const giggles = T('giggles');
  if (state.stage === 'egg') {
    bubble(T('knock'));
    sound.blip(genes.melody[0] + 12, 0.25);
  } else if (state.stage === 'larva') {
    bubble(giggles[Math.floor(Math.random() * giggles.length)]);
    sound.blip(genes.melody[4] + 12, 0.25);
  } else if (state.stage === 'cocoon') {
    bubble('zzz');
  }
}

function onAct() {
  if (state.busy) return;
  if (state.stage === 'egg') hatch();
  else if (state.stage === 'larva') feed();
  else if (state.stage === 'done') savePicture();
}

function wireBack() {
  const back = $('back');
  back.hidden = false;
  let timer = 0;
  back.addEventListener('click', () => {
    // Go back only when the visitor arrived from a real page. A fresh tab, a typed
    // address or a bookmark has no referrer, so "back" would leave for a blank tab: go home instead.
    if (window.history.length > 1 && document.referrer) {
      const here = location.href;
      window.history.back();
      timer = setTimeout(() => {
        if (location.href === here) location.assign('/');
      }, 700);
    } else {
      location.assign('/');
    }
  });
  window.addEventListener('pagehide', () => clearTimeout(timer));
}

function registerWorker() {
  if (!('serviceWorker' in navigator)) return;
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (location.protocol !== 'https:' && !local) return;
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

function init() {
  root.classList.add('js');
  $('tools').hidden = false;
  $('asked').hidden = false;
  const asked = $('asked-path');
  asked.textContent = clip(genes.path, 120);
  asked.title = genes.path;
  $('nursery').hidden = false;
  setupScene();
  wireBack();

  $('act').addEventListener('click', onAct);
  $('sun').addEventListener('click', tickleSun);
  $('scene').addEventListener('click', poke);
  $('stage').addEventListener('pointermove', lookAt);
  $('sound').addEventListener('click', () => {
    const on = sound.setEnabled(!sound.isOn());
    renderSound();
    if (on) sound.tune(genes.melody, 0.15, 0.4);
  });
  document.querySelectorAll('[data-lang]').forEach((button) =>
    button.addEventListener('click', () => {
      applyLang(button.dataset.lang);
      store.lang = state.lang;
      writeStore(store);
    }));

  let typed = '';
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || !event.key || event.key.length !== 1) return;
    typed = (typed + event.key.toLowerCase()).slice(-4);
    if (typed === 'silk') {
      typed = '';
      setNight(!state.night);
    }
  });

  applyLang(store.lang || detectLang(navigator.languages || [navigator.language]));
  greet();
  if (document.readyState === 'complete') registerWorker();
  else window.addEventListener('load', registerWorker);
}

init();
