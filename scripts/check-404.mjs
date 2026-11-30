// check-404.mjs: proves the 404 contract against a running site.
// Usage: node scripts/check-404.mjs [baseUrl]   (default http://localhost:8080)
// Missing routes must answer 404 with the nursery page, without redirects.
// Real pages and every asset must answer 200.
const base = (process.argv[2] || process.env.BASE_URL || 'http://localhost:8080').replace(/\/$/, '');

const missing = ['/ghost', '/deep/lost/page', '/a/b/c', '/feild-gide', '/moon/socks/for/sleepy/snails/', '/caf%C3%A9?x=1', '/%E0%A4%A4%E0%A4%BF%E0%A4%A4%E0%A4%B2%E0%A5%80'];
const found = ['/', '/field-guide/', '/about/', '/404.html', '/sw.js', '/favicon.svg',
  '/assets/nursery.css', '/assets/app.js', '/assets/home.js', '/assets/seed.js', '/assets/match.js',
  '/assets/art.js', '/assets/i18n.js', '/assets/sound.js', '/assets/games.js'];

let failures = 0;
const rows = [];

async function check(path, expected, method) {
  const res = await fetch(base + path, { method, redirect: 'manual', headers: { 'User-Agent': 'typillar-check/1.0' } });
  const body = method === 'GET' ? await res.text() : '';
  let ok = res.status === expected;
  let note = '';
  const type = res.headers.get('content-type') || '';
  if (ok && expected === 404 && !type.startsWith('text/html')) {
    ok = false;
    note = `content-type is "${type}", not text/html`;
  }
  if (ok && expected === 404 && method === 'GET' && !body.includes('This page doesn')) {
    ok = false;
    note = 'body is not the nursery page';
  }
  if (res.status >= 300 && res.status < 400) note = `redirects to ${res.headers.get('location')}`;
  if (!ok) failures++;
  rows.push(`${ok ? 'PASS' : 'FAIL'}  ${method.padEnd(4)} ${String(res.status).padEnd(4)} (want ${expected})  ${path}${note ? '  <- ' + note : ''}`);
}

for (const path of missing) {
  await check(path, 404, 'HEAD');
  await check(path, 404, 'GET');
}
for (const path of found) await check(path, 200, 'GET');

console.log(`Checking ${base}\n`);
console.log(rows.join('\n'));
console.log(failures ? `\n${failures} check(s) failed.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
