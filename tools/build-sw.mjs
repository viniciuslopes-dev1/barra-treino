// Gera sw.js com a lista de arquivos e uma versão tirada do conteúdo deles. Rode depois de qualquer mudança: node tools/build-sw.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const raiz = new URL('..', import.meta.url).pathname;
const lista = (d) => readdirSync(raiz + d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? lista(`${d}${e.name}/`) : `${d}${e.name}`));
const arquivos = ['index.html', 'manifest.webmanifest', ...['css/', 'js/', 'data/', 'vendor/', 'fonts/', 'img/'].flatMap(lista)].sort();
const h = createHash('sha256');
for (const a of arquivos) h.update(a).update(readFileSync(raiz + a));
const nucleo = arquivos.filter((a) => !a.startsWith('img/ex/') && !a.endsWith('.md')), fotos = arquivos.filter((a) => a.startsWith('img/ex/'));
writeFileSync(raiz + 'sw.js', `// Gerado por tools/build-sw.mjs. Não edite à mão.
const VERSAO = 'barra-${h.digest('hex').slice(0, 12)}', FOTOS = 'barra-fotos';
const NUCLEO = ${JSON.stringify(['./', ...nucleo])};
const IMAGENS = ${JSON.stringify(fotos.map((f) => f.split('/').map(encodeURIComponent).join('/')))};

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
`);
console.log(arquivos.length, 'arquivos');
