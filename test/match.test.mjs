import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggestRoute, editDistance, cleanToken } from '../public/assets/match.js';

test('typos find their way back to a real room', () => {
  assert.equal(suggestRoute('/feild-gide')?.path, '/field-guide/');
  assert.equal(suggestRoute('/field-guid')?.path, '/field-guide/');
  assert.equal(suggestRoute('/fieldguide')?.path, '/field-guide/');
  assert.equal(suggestRoute('/Field_Guide.html')?.path, '/field-guide/');
  assert.equal(suggestRoute('/abuot')?.path, '/about/');
  assert.equal(suggestRoute('/about-us/')?.path, '/about/');
  assert.equal(suggestRoute('/hoem')?.path, '/');
  assert.equal(suggestRoute('/help')?.path, '/field-guide/');
});

test('a nested typo still matches the word that is close', () => {
  assert.equal(suggestRoute('/nursery/feild-guide/typillars')?.path, '/field-guide/');
});

test('nonsense gets no suggestion instead of a bad one', () => {
  assert.equal(suggestRoute('/ghost'), null);
  assert.equal(suggestRoute('/deep/lost/page'), null);
  assert.equal(suggestRoute('/a/b/c'), null);
  assert.equal(suggestRoute('/'), null);
  assert.equal(suggestRoute('/%ZZ'), null);
  assert.equal(suggestRoute('/moon/socks/for/sleepy/snails'), null, 'socks is not docs');
});

test('edit distance counts swaps as one step', () => {
  assert.equal(editDistance('abuot', 'about'), 1);
  assert.equal(editDistance('feild', 'field'), 1);
  assert.equal(editDistance('', 'abc'), 3);
  assert.equal(cleanToken('Field_Guide.HTML'), 'field-guide');
});
