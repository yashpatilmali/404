// home.js: shows the butterflies you raised on the home page, and enables offline mode.
import { genesFor } from './seed.js';
import { butterflySvg } from './art.js';

function showBranch() {
  let flock = [];
  try {
    const data = JSON.parse(localStorage.getItem('typillar-nursery:v1') || '{}');
    flock = Array.isArray(data.flock) ? data.flock : [];
  } catch {
    return;
  }
  flock = flock.filter((b) => b && typeof b.path === 'string' && b.path.length < 600).slice(-12).reverse();
  if (!flock.length) return;
  document.getElementById('branch-text').textContent = flock.length === 1
    ? 'One butterfly you raised lives here now. Visit its wrong turn again:'
    : `${flock.length} butterflies you raised live here now. Visit their wrong turns again:`;
  const list = document.getElementById('branch-list');
  for (const bird of flock) {
    const genes = genesFor(bird.path);
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = genes.path;
    link.textContent = genes.path.length > 28 ? genes.path.slice(0, 27) + '…' : genes.path;
    const name = document.createElement('span');
    name.textContent = genes.species;
    item.append(butterflySvg(genes, { golden: Boolean(bird.golden), size: 72 }), link, document.createElement('br'), name);
    list.append(item);
  }
  document.getElementById('branch-box').hidden = false;
}

showBranch();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
