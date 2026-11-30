import { test } from 'node:test';
import assert from 'node:assert/strict';
import { genesFor, hashString, pathSegments, displayPath, seedKey, safeDecode, stitchWord } from '../public/assets/seed.js';

test('the same address always hatches the same creature', () => {
  const a = genesFor('/deep/lost/page');
  const b = genesFor('/deep/lost/page');
  assert.deepEqual(a, b);
});

test('trailing slashes, query strings and letter case do not change the creature', () => {
  const base = genesFor('/deep/lost/page');
  assert.equal(genesFor('/deep/lost/page/').seed, base.seed);
  assert.equal(genesFor('/deep/lost/page?utm=x#top').seed, base.seed);
  assert.equal(genesFor('/Deep/Lost/Page').seed, base.seed);
  assert.equal(genesFor('//deep//lost/page').seed, base.seed);
});

test('different addresses give different creatures', () => {
  const paths = ['/ghost', '/deep/lost/page', '/a/b/c', '/feild-gide', '/moon/socks', '/x', '/y', '/abuot'];
  const seeds = new Set(paths.map((p) => genesFor(p).seed));
  assert.equal(seeds.size, paths.length);
  const looks = new Set(paths.map((p) => {
    const g = genesFor(p);
    return `${g.colors.body.id}/${g.colors.second.id}/${g.pattern}/${g.species}`;
  }));
  assert.ok(looks.size >= paths.length - 1, 'looks should almost never collide');
});

test('one body segment per path word, six shown and the rest counted', () => {
  assert.deepEqual(genesFor('/deep/lost/page').shown, ['deep', 'lost', 'page']);
  const long = genesFor('/1/2/3/4/5/6/7/8/9');
  assert.equal(long.shown.length, 6);
  assert.equal(long.extra, 3);
  assert.deepEqual(genesFor('/').words, ['?']);
});

test('creature colours are three different felts', () => {
  for (const p of ['/ghost', '/deep/lost/page', '/a/b/c', '/q']) {
    const { body, second, accent } = genesFor(p).colors;
    assert.equal(new Set([body.id, second.id, accent.id]).size, 3);
  }
});

test('unicode, malformed escapes and long words are survivable', () => {
  assert.equal(safeDecode('%E0%A4'), '%E0%A4');
  assert.deepEqual(pathSegments('/%E0%A4%A4%E0%A4%BF%E0%A4%A4/%ZZ'), ['तित', '%ZZ']);
  assert.equal(displayPath('/caf%C3%A9/'), '/café');
  assert.equal(seedKey('/CAFÉ'), '/café');
  assert.equal(stitchWord('supercalifragilistic'), 'superc…');
  assert.equal(stitchWord('🦋🦋🦋🦋🦋🦋🦋🦋'), '🦋🦋🦋🦋🦋🦋…');
  const g = genesFor('/' + 'a'.repeat(5000));
  assert.ok(g.nickname.length <= 18);
});

test('hash is a 32-bit unsigned integer and stable', () => {
  const h = hashString('/ghost');
  assert.equal(h, hashString('/ghost'));
  assert.ok(Number.isInteger(h) && h >= 0 && h <= 0xffffffff);
  assert.notEqual(h, hashString('/ghosts'));
});

test('each address hums a seven note melody in range', () => {
  const { melody } = genesFor('/ghost');
  assert.equal(melody.length, 7);
  for (const note of melody) assert.ok(note >= 57 && note <= 86);
});
