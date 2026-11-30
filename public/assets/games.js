// games.js: four optional mini games. Loaded only when a game card is opened.
// No timers, no game over. Every game works by tap and keyboard and talks to screen readers.
import { mulberry32 } from './seed.js';
import { el, INK } from './art.js';

let dialog = null;
let opener = null;

/** Small HTML helper. Strings become text nodes, never markup. */
function h(tag, attrs = {}, kids = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const kid of [].concat(kids)) if (kid !== null && kid !== undefined && kid !== false) node.append(kid);
  return node;
}

function shuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function icon(d, extra = {}) {
  return el('svg', { viewBox: '0 0 24 24', class: 'ico', 'aria-hidden': 'true', focusable: 'false' },
    el('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...extra }));
}

function critter(color) {
  return el('svg', { viewBox: '-20 -20 40 40', 'aria-hidden': 'true', focusable: 'false' }, [
    el('circle', { r: 15, fill: color, stroke: INK.plum, 'stroke-width': 2 }),
    el('circle', { cx: -5, cy: -3, r: 4, fill: '#fff', stroke: INK.plum, 'stroke-width': 1 }),
    el('circle', { cx: 6, cy: -3, r: 4, fill: '#fff', stroke: INK.plum, 'stroke-width': 1 }),
    el('circle', { cx: -4, cy: -2, r: 2.2, fill: INK.plum }),
    el('circle', { cx: 7, cy: -2, r: 2.2, fill: INK.plum }),
    el('path', { d: 'M-3 6q3 3 6 0', fill: 'none', stroke: INK.plum, 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
    el('path', { d: 'M-5 -14q-3 -6 -6 -6M5 -14q3 -6 6 -6', fill: 'none', stroke: INK.plum, 'stroke-width': 1.8, 'stroke-linecap': 'round' })
  ]);
}

function house() {
  return el('svg', { viewBox: '-20 -20 40 40', 'aria-hidden': 'true', focusable: 'false' }, [
    el('path', { d: 'M-15 -1L0 -15L15 -1Z', fill: INK.coral, stroke: INK.plum, 'stroke-width': 2, 'stroke-linejoin': 'round' }),
    el('rect', { x: -11, y: -2, width: 22, height: 16, fill: INK.butter, stroke: INK.plum, 'stroke-width': 2 }),
    el('rect', { x: -3, y: 4, width: 6, height: 10, fill: INK.plum })
  ]);
}

/* ------------------------------------------------------------ Path Home */

function pathHome(ctx, body, say, win) {
  const N = 5;
  const rng = mulberry32(ctx.genes.seed ^ 0x9e3779b9);
  const walls = Array.from({ length: N * N }, () => ({ n: true, e: true, s: true, w: true }));
  const STEP = { n: [0, -1, 's'], e: [1, 0, 'w'], s: [0, 1, 'n'], w: [-1, 0, 'e'] };
  // Depth-first carving makes a perfect maze: every cell is reachable, so it is always solvable.
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const x = cur % N;
    const y = Math.floor(cur / N);
    const options = Object.entries(STEP).filter(([, [dx, dy]]) => {
      const nx = x + dx;
      const ny = y + dy;
      return nx >= 0 && ny >= 0 && nx < N && ny < N && !seen.has(ny * N + nx);
    });
    if (!options.length) {
      stack.pop();
      continue;
    }
    const [dir, [dx, dy, back]] = options[Math.floor(rng() * options.length)];
    const next = (y + dy) * N + (x + dx);
    walls[cur][dir] = false;
    walls[next][back] = false;
    seen.add(next);
    stack.push(next);
  }

  let pos = 0;
  let done = false;
  const goal = N * N - 1;
  const cells = walls.map((w, i) => h('div', {
    class: `cell${w.n ? ' n' : ''}${w.e ? ' e' : ''}${w.s ? ' s' : ''}${w.w ? ' w' : ''}`,
    onclick: () => tapCell(i)
  }));
  const grid = h('div', { class: 'maze', tabindex: 0, role: 'application', 'aria-label': ctx.T('maze-label'), 'data-autofocus': true }, cells);
  const token = critter(ctx.genes.colors.body.base);
  cells[goal].append(house());

  const opens = () => Object.keys(STEP).filter((d) => !walls[pos][d]).map((d) => ctx.T(`dir-${d}`)).join(', ');
  const render = () => cells[pos].append(token);

  function move(dir) {
    if (done) return;
    if (walls[pos][dir]) {
      say(ctx.T('maze-wall'));
      ctx.sound.blip(55, 0.3);
      if (!ctx.calm()) {
        grid.classList.remove('bump');
        void grid.offsetWidth;
        grid.classList.add('bump');
      }
      return;
    }
    const [dx, dy] = STEP[dir];
    pos += dy * N + dx;
    render();
    ctx.sound.blip(72 + (pos % 5) * 2, 0.25);
    if (pos === goal) {
      done = true;
      win('hat');
      return;
    }
    say(`${ctx.T(`dir-${dir}`)}. ${ctx.T('maze-open')} ${opens()}.`);
  }

  function tapCell(i) {
    const dx = (i % N) - (pos % N);
    const dy = Math.floor(i / N) - Math.floor(pos / N);
    if (Math.abs(dx) + Math.abs(dy) !== 1) return;
    move(dx === 1 ? 'e' : dx === -1 ? 'w' : dy === 1 ? 's' : 'n');
  }

  grid.addEventListener('keydown', (event) => {
    const dir = { ArrowUp: 'n', ArrowDown: 's', ArrowLeft: 'w', ArrowRight: 'e' }[event.key];
    if (!dir) return;
    event.preventDefault();
    move(dir);
  });

  const arrows = { n: 'M12 19V5M6 11l6-6 6 6', w: 'M19 12H5M11 6l-6 6 6 6', s: 'M12 5v14M6 13l6 6 6-6', e: 'M5 12h14M13 6l6 6-6 6' };
  const pad = h('div', { class: 'pad' }, ['n', 'w', 's', 'e'].map((d) =>
    h('button', { type: 'button', class: `pad-${d}`, onclick: () => move(d) }, [icon(arrows[d]), h('span', { text: ctx.T(`dir-${d}`) })])));

  body.append(grid, pad);
  render();
  say(`${ctx.T('maze-open')} ${opens()}.`);
}

/* --------------------------------------------------------- Letter Lunch */

function letterLunch(ctx, body, say, win) {
  const last = String(ctx.genes.words[ctx.genes.words.length - 1] || '').toUpperCase().replace(/[^A-Z]/g, '');
  const word = last.length >= 2 && last.length <= 6 ? last : 'HOME';
  const rng = mulberry32(ctx.genes.seed ^ 0x51ed);
  const spare = 'ABCDEFGHIKLMNOPRSTUWY'.split('').filter((c) => !word.includes(c));
  const pool = shuffle([...word, spare[Math.floor(rng() * spare.length)], spare[Math.floor(rng() * spare.length)]], rng);
  let next = 0;

  const { body: felt, second } = ctx.genes.colors;
  const mini = el('svg', { class: 'mini', viewBox: '0 0 260 64', 'aria-hidden': 'true', focusable: 'false' });
  const drawMini = () => {
    mini.replaceChildren();
    const count = next + 1;
    const startX = 130 - (count * 30) / 2;
    for (let i = 0; i < next; i++) {
      mini.append(el('circle', { cx: startX + i * 30 + 15, cy: 40, r: 15, fill: i % 2 ? second.base : felt.base, stroke: INK.plum, 'stroke-width': 2 }));
      mini.append(el('text', { x: startX + i * 30 + 15, y: 45, 'text-anchor': 'middle', 'font-size': 14, class: 'stitch-text' }, word[i]));
    }
    const hx = startX + next * 30 + 15;
    mini.append(el('g', { transform: `translate(${hx} 34) scale(.9)` }, [...critter(felt.base).childNodes]));
  };

  const slots = [...word].map((c) => h('span', { class: 'slot', 'aria-hidden': 'true', text: c }));
  const wordRow = h('div', { class: 'word' }, slots);
  const leaves = pool.map((letter) => h('button', {
    type: 'button',
    class: 'leaf-btn',
    'aria-label': `${ctx.T('leaf')} ${letter}`,
    onclick: (event) => pick(event.currentTarget, letter)
  }, letter));

  function pick(button, letter) {
    if (next >= word.length || button.getAttribute('aria-disabled') === 'true') return;
    if (letter !== word[next]) {
      say(ctx.say('ll-wrong', { letter: word[next] }));
      return;
    }
    button.setAttribute('aria-disabled', 'true');
    slots[next].classList.add('got');
    next += 1;
    drawMini();
    ctx.sound.blip(67 + next * 2, 0.3);
    if (next === word.length) win('scarf');
    else say(ctx.say('ll-good', { letter, n: next, total: word.length }));
  }

  leaves[0].setAttribute('data-autofocus', '');
  body.append(mini, wordRow, h('div', { class: 'leaves' }, leaves));
  drawMini();
  say(ctx.say('ll-start', { word }));
}

/* ----------------------------------------------------------- Wing Pairs */

const WING_SHAPES = {
  round: ['M2 -4C8 -30 40 -38 46 -18C50 -6 30 2 3 1Z', 'M3 3C24 2 38 14 32 28C26 40 8 32 3 10Z'],
  pointed: ['M2 -4C16 -22 40 -38 56 -40C46 -22 36 -6 3 1Z', 'M3 3C20 4 34 12 42 32C24 32 10 22 3 10Z'],
  tailed: ['M2 -4C8 -28 36 -36 42 -18C46 -6 28 2 3 1Z', 'M3 3C22 2 34 12 30 24L36 44C28 42 24 34 22 28C14 28 6 20 3 10Z'],
  wavy: ['M2 -4C10 -30 30 -36 40 -30Q48 -24 44 -18Q52 -12 44 -6Q48 0 3 1Z', 'M3 3Q20 0 26 10Q36 12 30 20Q36 28 24 30Q18 36 3 10Z']
};

function wingArt(shape, color) {
  const [fore, hind] = WING_SHAPES[shape];
  const side = (flip) => el('g', { transform: flip ? 'scale(-1 1)' : null }, [
    el('path', { d: hind, fill: color, stroke: INK.plum, 'stroke-width': 2, 'stroke-linejoin': 'round' }),
    el('path', { d: fore, fill: color, stroke: INK.plum, 'stroke-width': 2, 'stroke-linejoin': 'round' }),
    el('path', { d: fore, fill: 'none', stroke: '#fff', 'stroke-width': 1.3, 'stroke-dasharray': '3 3', transform: 'scale(.75)' })
  ]);
  return el('svg', { viewBox: '-60 -46 120 96', 'aria-hidden': 'true', focusable: 'false' }, [
    side(false), side(true),
    el('ellipse', { cy: 4, rx: 4.5, ry: 16, fill: INK.plum })
  ]);
}

function wingPairs(ctx, body, say, win) {
  const rng = mulberry32(ctx.genes.seed ^ 0xb17e);
  const { body: a, second: b, accent: c } = ctx.genes.colors;
  const colors = { round: a.base, pointed: b.base, tailed: c.base, wavy: INK.coral };
  const deck = shuffle(Object.keys(WING_SHAPES).flatMap((s) => [s, s]), rng);
  let open = [];
  let found = 0;
  const label = (i, state) => {
    const base = `${ctx.T('wp-card')} ${i + 1}`;
    if (state === 'down') return base;
    const name = `${base}: ${ctx.T(`shape-${deck[i]}`)}`;
    return state === 'done' ? `${name}, ${ctx.T('wp-matched')}` : name;
  };
  const cards = deck.map((shape, i) => h('button', {
    type: 'button', class: 'pair-card', 'data-state': 'down', 'aria-label': label(i, 'down'), onclick: () => flip(i)
  }));
  const show = (i, state) => {
    const card = cards[i];
    card.dataset.state = state;
    card.setAttribute('aria-label', label(i, state));
    card.replaceChildren(state === 'down' ? '' : wingArt(deck[i], colors[deck[i]]));
  };

  function flip(i) {
    if (cards[i].dataset.state !== 'down') return;
    if (open.length === 2) {
      open.forEach((j) => show(j, 'down'));
      open = [];
    }
    show(i, 'up');
    open.push(i);
    ctx.sound.blip(70 + open.length * 3, 0.25);
    if (open.length < 2) return;
    const [x, y] = open;
    if (deck[x] === deck[y]) {
      show(x, 'done');
      show(y, 'done');
      open = [];
      found += 1;
      if (found === 4) win('crown');
      else say(ctx.say('wp-match', { shape: ctx.T(`shape-${deck[x]}`) }));
    } else {
      say(ctx.T('wp-miss'));
    }
  }

  cards[0].setAttribute('data-autofocus', '');
  body.append(h('div', { class: 'pairs' }, cards));
  say(ctx.T('g-wings-tip'));
}

/* ---------------------------------------------------------- Flower Song */

const FLOWERS = [
  { id: 'daisy', color: '#FFFDF7', center: INK.butter, note: 64, petals: 8 },
  { id: 'tulip', color: INK.coral, center: INK.plum, note: 67, petals: 3 },
  { id: 'bell', color: '#C9B3E6', center: INK.butter, note: 71, petals: 5 },
  { id: 'star', color: INK.butter, center: INK.coral, note: 74, petals: 5 }
];

function flowerArt(f) {
  const g = el('svg', { viewBox: '-24 -24 48 48', 'aria-hidden': 'true', focusable: 'false' });
  for (let i = 0; i < f.petals; i++) {
    const a = (i * 360) / f.petals;
    const petal = f.id === 'star' ? 'M0 -4L4 -20L-4 -20Z' : f.id === 'tulip' ? 'M0 0C-10 -6 -8 -20 0 -21C8 -20 10 -6 0 0Z' : 'M0 0C-6 -6 -6 -17 0 -19C6 -17 6 -6 0 0Z';
    g.append(el('path', { d: petal, fill: f.color, stroke: INK.plum, 'stroke-width': 1.6, transform: `rotate(${a})`, 'stroke-linejoin': 'round' }));
  }
  g.append(el('circle', { r: 6, fill: f.center, stroke: INK.plum, 'stroke-width': 1.6 }));
  return g;
}

function flowerSong(ctx, body, say, win) {
  const rng = mulberry32(ctx.genes.seed ^ 0xf10e);
  const tune = Array.from({ length: 5 }, () => Math.floor(rng() * 4));
  let round = 1;
  let step = 0;
  let playing = false;
  let finished = false;
  const buttons = FLOWERS.map((f, i) => h('button', { type: 'button', class: 'flower-btn', onclick: () => tap(i) }, [flowerArt(f), h('span', { text: ctx.T(`fl-${f.id}`) })]));
  const again = h('button', { type: 'button', class: 'chip-btn', onclick: () => play() }, [icon('M4 12a8 8 0 1 0 3-6.3M4 4v4h4'), h('span', { text: ctx.T('fs-again') })]);
  const pattern = () => tune.slice(0, round + 1);
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function play() {
    if (playing || finished) return;
    playing = true;
    step = 0;
    say(ctx.say('fs-watch', { list: pattern().map((i) => ctx.T(`fl-${FLOWERS[i].id}`)).join(', ') }));
    await wait(500);
    for (const i of pattern()) {
      buttons[i].classList.add('lit');
      ctx.sound.blip(FLOWERS[i].note, 0.4);
      await wait(750);
      buttons[i].classList.remove('lit');
      await wait(300);
    }
    playing = false;
    say(ctx.T('fs-turn'));
  }

  function tap(i) {
    if (playing || finished) return;
    ctx.sound.blip(FLOWERS[i].note, 0.4);
    if (i !== pattern()[step]) {
      say(ctx.T('fs-wrong'));
      setTimeout(play, 900);
      return;
    }
    step += 1;
    if (step < pattern().length) return;
    if (round === 4) {
      finished = true;
      win('lantern');
      return;
    }
    say(ctx.say('fs-good', { n: round }));
    round += 1;
    setTimeout(play, 1100);
  }

  buttons[0].setAttribute('data-autofocus', '');
  body.append(h('div', { class: 'flowers' }, buttons), h('div', { class: 'again-row' }, again));
  play();
}

const BUILDERS = { maze: pathHome, letters: letterLunch, wings: wingPairs, song: flowerSong };

/** Opens a game in a modal dialog. Esc or Close returns focus to the game card. */
export function openGame(id, ctx, card) {
  opener = card;
  if (!dialog) {
    dialog = h('dialog', { class: 'game-dlg', 'aria-labelledby': 'game-title' });
    dialog.addEventListener('close', () => opener?.focus());
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    document.body.append(dialog);
  }
  const status = h('p', { class: 'game-status', role: 'status', 'aria-live': 'polite' });
  const body = h('div', { class: 'game-body' });
  const say = (text) => {
    status.textContent = text;
  };
  const win = (charm) => {
    say(`${ctx.T(`yay-${id}`)} ${ctx.say('charm-won', { charm: ctx.T(`charm-${charm}`) })}`);
    ctx.onWin(id, charm);
  };
  dialog.replaceChildren(h('div', { class: 'game-in' }, [
    h('div', { class: 'game-head' }, [
      h('h2', { id: 'game-title', text: ctx.T(`g-${id}`) }),
      h('button', { type: 'button', class: 'game-close', 'aria-label': ctx.T('close'), onclick: () => dialog.close() }, icon('M6 6l12 12M18 6 6 18'))
    ]),
    h('p', { class: 'game-tip', text: ctx.T(`g-${id}-tip`) }),
    body,
    status
  ]));
  BUILDERS[id](ctx, body, say, win);
  dialog.showModal();
  dialog.querySelector('[data-autofocus]')?.focus();
}
