// match.js: "it knows the way back". Fuzzy-matches a broken path to a real room.
// Pure functions only, so Node tests can import this file directly.
import { pathSegments } from './seed.js';

export const ROUTES = [
  { path: '/field-guide/', words: ['field-guide', 'fieldguide', 'guide', 'field', 'help', 'faq', 'typillar', 'typillars', 'species', 'manual', 'docs', 'howto'] },
  { path: '/about/', words: ['about', 'about-us', 'aboutus', 'info', 'credits', 'contact', 'team', 'disclosure', 'colophon'] },
  { path: '/', words: ['home', 'index', 'start', 'main', 'welcome', 'nursery', 'homepage'] }
];

/** Optimal string alignment distance (Levenshtein plus adjacent swaps). */
export function editDistance(a, b) {
  const s = Array.from(a);
  const t = Array.from(b);
  const rows = s.length + 1;
  const cols = t.length + 1;
  const d = Array.from({ length: rows }, (_, i) => {
    const row = new Array(cols).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j < cols; j++) d[0][j] = j;
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[rows - 1][cols - 1];
}

/** 1 means identical, 0 means nothing in common. */
export function similarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const longest = Math.max(Array.from(a).length, Array.from(b).length);
  let score = 1 - editDistance(a, b) / longest;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short.length >= 5 && short.length / long.length >= 0.6 && long.includes(short)) score = Math.max(score, 0.86);
  return score;
}

/** Lowercase, drop file extensions, unify separators. */
export function cleanToken(text) {
  return String(text)
    .toLowerCase()
    .replace(/\.(html?|php|aspx?|jsp)$/, '')
    .replace(/[\s_+.]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Best real room for a broken path, or null when nothing is close.
 * Returns { path, score }.
 */
export function suggestRoute(pathname, routes = ROUTES, threshold = 0.67) {
  const parts = pathSegments(pathname).map(cleanToken).filter(Boolean);
  if (!parts.length) return null;
  const tokens = new Set(parts);
  tokens.add(parts.join('-'));
  tokens.add(parts.join(''));
  for (const part of parts) tokens.add(part.replace(/-/g, ''));

  let best = null;
  for (const route of routes) {
    for (const word of route.words) {
      for (const token of tokens) {
        const score = similarity(token, word);
        if (!best || score > best.score) best = { path: route.path, score };
      }
    }
  }
  return best && best.score >= threshold ? best : null;
}
