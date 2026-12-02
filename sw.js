// Fuga do Bandola: guarda o jogo no celular para abrir rápido e funcionar sem internet.
// Sempre tenta a versão nova da internet primeiro; sem internet, usa a guardada.
const CACHE = 'fuga-do-bandola-3';
const ARQUIVOS = ['./', 'index.html', 'manifest.webmanifest', 'lib/three.min.js',
  'js/personagens.js', 'js/cenario.js', 'js/regioes.js', 'js/novidades.js', 'js/som.js', 'js/v05.js', 'js/inscritos.js', 'js/jogo.js',
  'audio/bandola.mp3', 'audio/falas_bandola.json', 'audio/menu.mp3', 'icones/icone-192.png', 'icones/icone-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(resp => {
    if (resp.ok) { const copia = resp.clone(); caches.open(CACHE).then(c => c.put(r, copia)); }
    return resp;
  }).catch(() => caches.match(r, { ignoreSearch: true })));
});
