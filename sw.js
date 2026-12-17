/* Président — cache persistant intelligent (service worker)
 * - Chaque ressource (modèles 3D, textures, images, pages, bibliothèques) est téléchargée UNE fois puis gardée sur l'appareil.
 * - Les versions viennent de asset-manifest.json (une empreinte par fichier) : seuls les fichiers modifiés/ajoutés sont retéléchargés.
 * - Vérification des versions au plus toutes les 6 h (un seul petit fichier), jamais en boucle en arrière-plan.
 * - Après le premier chargement, le jeu fonctionne hors connexion.
 */
const FILES = 'pg-fichiers';          // ressources
const META = 'pg-meta';               // manifeste + empreintes des fichiers en cache
const MANIFEST = 'asset-manifest.json';
const EVERY = 6 * 3600 * 1000;        // délai minimal entre deux vérifications de version (utilisation du jeu)
const NAV_EVERY = 60 * 1000;          // au lancement d'une page : on s'assure d'avoir la dernière version des pages (manifeste de 2 Ko, au plus 1 fois / minute)
const CDN = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net'];   // bibliothèques versionnées (three.js) : gardées définitivement
const BASE = new URL('./', self.registration.scope).href;
const PASS = new Set([MANIFEST, 'sw.js']);                  // jamais mis en cache par nous
let state = null, flushT = 0;

const rel = u => { const p = new URL(u, BASE); if (p.origin !== new URL(BASE).origin) return null; let r = decodeURIComponent(p.pathname.slice(new URL(BASE).pathname.length)); return r === '' ? 'index.html' : r; };

async function load() {
  if (state) return state;
  const c = await caches.open(META);
  const r = await c.match('state');
  state = r ? await r.json().catch(() => null) : null;
  if (!state || typeof state !== 'object') state = {};
  state.files = state.files || {};      // chemin -> empreinte du manifeste lors du téléchargement
  state.man = state.man || null;        // dernier manifeste connu {chemin: empreinte}
  state.last = state.last || 0;         // dernière vérification
  state.e = state.e || {};              // ETag mémorisé de chaque fichier (revalidation 304 : rien à retélécharger si inchangé)
  state.t = state.t || {};              // dernière revérification des fichiers absents du manifeste (ajoutés à la main, ex. pnj*.glb)
  return state;
}
function flush() {                      // écriture groupée (évite des écritures à chaque requête)
  clearTimeout(flushT);
  flushT = setTimeout(async () => { try { const c = await caches.open(META); await c.put('state', new Response(JSON.stringify(state))); } catch (e) {} }, 800);
}
const bcast = async msg => { for (const c of await self.clients.matchAll()) c.postMessage(msg); };

async function store(cache, key, res, st, r, hash) {
  await cache.put(key, res.clone());
  if (r !== null) { st.files[r] = hash || ''; if (!hash) st.t[r] = Date.now(); const et = res.headers && res.headers.get('ETag'); if (et) st.e[r] = et; flush(); }
}

// revalidation conditionnelle (If-None-Match) : 304 = fichier identique, on ne télécharge rien
async function revalidate(cache, key, st, r, want) {
  const et = st.e[r];
  const n = await fetch(new Request(key.url, et ? { headers: { 'If-None-Match': et } } : { cache: 'reload' }));
  if (n.status === 304) { if (want !== undefined) st.files[r] = want; st.t[r] = Date.now(); flush(); return null; }
  if (n.ok && n.status === 200) { await store(cache, key, n, st, r, want); return n; }
  return null;
}
async function handle(req) {
  if (req.mode === 'navigate') { try { await Promise.race([check(false, NAV_EVERY), new Promise(r => setTimeout(r, 3000))]); } catch (e) {} }
  const url = new URL(req.url), r = rel(req.url), st = await load(), cache = await caches.open(FILES);
  const key = r !== null ? new Request(BASE + (r === '' ? 'index.html' : r.split('/').map(encodeURIComponent).join('/'))) : req;
  const want = r !== null && st.man ? st.man[r] : undefined;   // empreinte attendue (si le fichier est au manifeste)
  const hit = await cache.match(key);
  if (hit) {
    const fresh = want === undefined || st.files[r] === want;
    if (fresh) {                                                   // déjà à jour : zéro téléchargement
      // fichier absent du manifeste (ajouté sans régénérer) : on le revérifie en douce au plus 1 fois / 6 h (réponse 304 = presque rien téléchargé)
      if (want === undefined && r !== null && /\.(glb|png|jpe?g|webp|json)$/i.test(r) && Date.now() - (st.t[r] || 0) > EVERY) {
        st.t[r] = Date.now(); flush();
        revalidate(cache, key, st, r, undefined).catch(() => {});
      }
      return hit;
    }
    try {                                                          // modifié : on ne retélécharge que celui-là
      // fichier jamais empreint jusque-là (ajouté à la main) : revalidation 304 ; fichier modifié : rechargement complet
      if (st.files[r] === '' && st.e[r]) { const n = await revalidate(cache, key, st, r, want); return n || hit; }
      const n = await fetch(new Request(key.url, { cache: 'reload' }));
      if (n.ok) { await store(cache, key, n, st, r, want); return n; }
    } catch (e) {}
    return hit;                                                    // hors connexion : ancienne version
  }
  const n = await fetch(req.mode === 'navigate' ? key.url : req);  // jamais téléchargé : une seule fois
  if ((n.ok && n.status === 200) || n.type === 'opaque') await store(cache, key, n, st, r, want);
  return n;
}

async function check(force, every) {
  const st = await load();
  if (!force && Date.now() - st.last < (every || EVERY)) return { skipped: true };
  st.last = Date.now(); flush();
  let man;
  try {
    const res = await fetch(MANIFEST + '?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return { error: res.status };
    man = (await res.json()).files;
  } catch (e) { return { offline: true }; }
  const old = st.man, cache = await caches.open(FILES), changed = [], removed = [];
  for (const k of Object.keys(st.files)) {
    if (!(k in man) && old && (k in old)) { removed.push(k); await cache.delete(new Request(BASE + k.split('/').map(encodeURIComponent).join('/'))); delete st.files[k]; }
    else if (k in man && st.files[k] !== man[k]) changed.push(k);
  }
  st.man = man; flush();
  // pages principales modifiées : mises à jour tout de suite (elles seules) ; le reste se met à jour à la prochaine utilisation
  for (const k of changed.filter(f => /\.html$/.test(f))) {
    try { const key = new Request(BASE + k); const n = await fetch(new Request(key.url, { cache: 'reload' })); if (n.ok) await store(cache, key, n, st, k, man[k]); } catch (e) {}
  }
  if (changed.length || removed.length) bcast({ type: 'updated', changed, removed });
  return { changed, removed, first: !old };
}

// Pré-chargement complet : à l'ouverture du jeu, tous les fichiers du manifeste (modèles 3D, textures, pubs, pages...) sont mis en cache en arrière-plan.
// Aux ouvertures suivantes, seuls les fichiers dont l'empreinte a changé (ou nouveaux) sont téléchargés.
let pcBusy = false;
async function precache() {
  if (pcBusy) return; pcBusy = true;
  try {
    const st = await load(); if (!st.man) await check(true);
    const man = st.man || {}, cache = await caches.open(FILES), todo = [];
    for (const r of Object.keys(man)) {
      if (PASS.has(r) || !/\.(glb|png|jpe?g|webp|json|html|js|css|ogg|mp3|svg)$/i.test(r)) continue;
      const key = new Request(BASE + r.split('/').map(encodeURIComponent).join('/'));
      if (st.files[r] === man[r] && await cache.match(key)) continue;
      todo.push([r, key]);
    }
    let i = 0;
    let done = 0; const worker = async () => { while (i < todo.length) { const [r, key] = todo[i++]; try { const n = await fetch(new Request(key.url, { cache: 'reload' })); if (n.ok && n.status === 200) await store(cache, key, n, st, r, man[r]); } catch (e) {} done++; bcast({ type: 'precache-progress', done: done, total: todo.length }); } };
    await Promise.all([worker(), worker(), worker()]);
    flush(); bcast({ type: 'precached', n: todo.length });
  } catch (e) {} finally { pcBusy = false; }
}
self.addEventListener('install', e => { e.waitUntil((async () => {
  // première installation : on récupère seulement le manifeste (quelques Ko) ; les fichiers arrivent à l'usage
  try { await check(true); } catch (e) {}
  await self.skipWaiting();
})()); });
self.addEventListener('activate', e => { e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== FILES && k !== META) await caches.delete(k);
  await self.clients.claim();
})()); });
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || q.headers.has('range')) return;
  const own = rel(q.url);
  if (own !== null ? PASS.has(own) : !CDN.includes(u.host)) return;   // autres sites : on ne touche à rien
  e.respondWith(handle(q).catch(async () => (await (await caches.open(FILES)).match(new Request(BASE + 'index.html'))) || Response.error()));
});
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'check') e.waitUntil(check(!!d.force).then(r => e.source && e.source.postMessage({ type: 'checked', result: r })));
  if (d.type === 'precache') e.waitUntil(precache());
  if (d.type === 'clear') e.waitUntil((async () => { await caches.delete(FILES); await caches.delete(META); state = null; })());
});
