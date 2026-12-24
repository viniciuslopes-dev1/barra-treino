// Gerado por tools/build-sw.mjs. Não edite à mão.
const VERSAO = 'barra-2396dd423755', FOTOS = 'barra-fotos';
const NUCLEO = ["./","css/app.css","data/exercises.json","data/foods.json","fonts/anybody.woff2","img/boneco-fb.webp","img/boneco-ff.webp","img/boneco-mb.webp","img/boneco-mf.webp","img/icone-180.png","img/icone-192.png","img/icone-512.png","index.html","js/app.js","js/arte.js","js/barra.js","js/barras.js","js/boneco.js","js/calc.js","js/coach.js","js/conta.js","js/dados.js","js/foguinho.js","js/insights.js","js/niveis.js","js/nomes.js","js/placa.js","js/pontos.js","js/store.js","js/telas/coach.js","js/telas/conta.js","js/telas/dieta.js","js/telas/duelo.js","js/telas/evolucao.js","js/telas/hoje.js","js/telas/nivel.js","js/telas/perfil.js","js/telas/treino.js","js/ui.js","manifest.webmanifest","vendor/LICENCAS.md","vendor/anthropic.js","vendor/barras.js","vendor/preact-htm.js","vendor/supabase.js"];
const IMAGENS = ["img/ex/0.webp","img/ex/1.webp","img/ex/2.webp","img/ex/3.webp","img/ex/4.webp","img/ex/5.webp","img/ex/6.webp","img/ex/7.webp","img/ex/8.webp","img/ex/9.webp"];

self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(NUCLEO.map((u) => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('barra-') && k !== VERSAO && k !== FOTOS) await caches.delete(k);
  await self.clients.claim();
  // As fotos dos exercícios entram aos poucos; uma falha aqui não impede o app de abrir.
  const c = await caches.open(FOTOS);
  for (const u of IMAGENS) if (!(await c.match(u))) await c.add(u).catch(() => {});
})()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const achou = await caches.match(e.request, { ignoreSearch: true });
    if (achou) return achou;
    try {
      const r = await fetch(e.request);
      if (r.ok && u.pathname.includes('/img/ex/')) (await caches.open(FOTOS)).put(e.request, r.clone());
      return r;
    } catch (erro) {
      if (e.request.mode === 'navigate') return caches.match('./');
      throw erro;
    }
  })());
});
