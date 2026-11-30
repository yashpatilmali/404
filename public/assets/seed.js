// seed.js: turns a missing address into creature "genes".
// Pure functions only (no DOM), so Node tests can import this file directly.

/** decodeURIComponent that never throws on malformed escapes like "%E0%A4". */
export function safeDecode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** Path words, decoded. Query strings, hashes, empty and trailing slashes are ignored. */
export function pathSegments(pathname) {
  const raw = String(pathname ?? '/').split(/[?#]/)[0];
  return raw
    .split('/')
    .map((part) => safeDecode(part).trim())
    .filter(Boolean);
}

/** The path as people should read it: "/deep/lost/page". */
export function displayPath(pathname) {
  return '/' + pathSegments(pathname).join('/');
}

/** Seed key: same creature for /Ghost, /ghost/ and /ghost?x=1. */
export function seedKey(pathname) {
  return displayPath(pathname).toLowerCase();
}

/** FNV-1a over code points, finished with murmur3's fmix32 for a good spread. */
export function hashString(text) {
  let h = 0x811c9dc5;
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Small seeded PRNG returning floats in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Felt colours for creatures. Decorative only: page text never sits on these. */
export const FELT = [
  { id: 'coral', base: '#FF7A66', shade: '#D95A48' },
  { id: 'butter', base: '#FFD166', shade: '#D9A93D' },
  { id: 'sky', base: '#9FD3E6', shade: '#6FAFC6' },
  { id: 'mint', base: '#9ED9B3', shade: '#6DB487' },
  { id: 'lilac', base: '#C9B3E6', shade: '#9F86C6' },
  { id: 'peach', base: '#FFB38A', shade: '#E08B60' },
  { id: 'rose', base: '#F6A6C1', shade: '#D47E9C' },
  { id: 'moss', base: '#8DBF6E', shade: '#62964A' },
  { id: 'teal', base: '#5FB8B2', shade: '#3C918B' },
  { id: 'heather', base: '#A97BAB', shade: '#7F5582' }
];

export const PATTERNS = ['spots', 'stripes', 'hearts', 'zigzag', 'stars'];

const ADJECTIVES = [
  'Lesser', 'Greater', 'Velvet', 'Dappled', 'Speckled', 'Sleepy', 'Button-eyed', 'Woolly',
  'Patchwork', 'Ruffled', 'Polka', 'Hopeful', 'Wandering', 'Misplaced', 'Roundabout', 'Pocket',
  'Dozy', 'Blushing', 'Tufted', 'Moonlit'
];
const NOUNS = [
  'Thimble', 'Bramble', 'Biscuit', 'Marmalade', 'Button', 'Clover', 'Pebble', 'Crumpet',
  'Noodle', 'Teacup', 'Pudding', 'Mitten', 'Hazel', 'Pickle', 'Bobbin', 'Muffin', 'Sorrel', 'Puddle'
];
const KINDS = ['Fritillary', 'Ringlet', 'Skipper', 'Admiral', 'Hairstreak', 'Copper', 'Blue', 'Brimstone', 'Lacewing', 'Glider'];
const GENERA = ['Erratula', 'Misspella', 'Wanderella', 'Typillaria', 'Nullipagia', 'Lostiana'];
const SUFFIXES = ['ensis', 'ii', 'ella', 'oides', 'ata'];

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function pickOther(rng, list, avoid) {
  const options = list.filter((item) => !avoid.includes(item));
  return pick(rng, options);
}

/** Pseudo-Latin name: the genus comes from the seed, the epithet from the first word. */
export function latinName(segments, rng) {
  const genus = pick(rng, GENERA);
  const suffix = pick(rng, SUFFIXES);
  const letters = String(segments[0] || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 10);
  if (letters.length < 3) return `${genus} incognita`;
  const stem = /[aeiouy]$/.test(letters) && /^[aeiou]/.test(suffix) ? letters.slice(0, -1) : letters;
  return `${genus} ${stem}${suffix}`;
}

/** Shorten a word for stitching onto a felt segment. */
export function stitchWord(word, max = 7) {
  const chars = Array.from(String(word));
  return chars.length > max ? chars.slice(0, max - 1).join('') + '…' : chars.join('');
}

/**
 * Everything about a creature, worked out from the address alone.
 * Same address in, same creature out.
 */
export function genesFor(pathname) {
  const segments = pathSegments(pathname);
  const key = seedKey(pathname);
  const seed = hashString(key);
  const rng = mulberry32(seed);

  const body = pick(rng, FELT);
  const second = pickOther(rng, FELT, [body]);
  const accent = pickOther(rng, FELT, [body, second]);
  const pattern = pick(rng, PATTERNS);
  const adjective = pick(rng, ADJECTIVES);
  const noun = pick(rng, NOUNS);
  const tail = rng() < 0.28;
  const kind = tail ? 'Swallowtail' : pick(rng, KINDS);
  const latin = latinName(segments, rng);

  // Pentatonic tune: each address hums its own melody.
  const roots = [57, 60, 62, 64, 65, 67];
  const root = pick(rng, roots);
  const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19];
  let step = Math.floor(rng() * 4);
  const melody = [];
  for (let i = 0; i < 7; i++) {
    step = Math.max(0, Math.min(scale.length - 1, step + Math.floor(rng() * 5) - 2));
    melody.push(root + scale[step]);
  }

  const words = segments.length ? segments : ['?'];
  const shown = words.slice(0, 6);
  const nickname = stitchWord(words[words.length - 1], 18);

  return {
    key,
    seed,
    path: '/' + segments.join('/'),
    words,
    shown,
    extra: words.length - shown.length,
    nickname,
    colors: { body, second, accent },
    pattern,
    species: `${adjective} ${noun} ${kind}`,
    larva: `${noun} typillar`,
    latin,
    wings: {
      fore: 0.92 + rng() * 0.22,
      hind: 0.85 + rng() * 0.25,
      tail,
      eyespots: rng() < 0.5,
      tilt: (rng() - 0.5) * 10
    },
    melody,
    wiggle: 0.8 + rng() * 0.5
  };
}
