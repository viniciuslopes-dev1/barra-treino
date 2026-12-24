import { isoDe } from './calc.js';

// Estado único do app, salvo em partes: 'base', 'ativo', 'chat', 'cfg', 't:AAAA-MM' (treinos) e 'd:AAAA-MM' (diário).
export const S = {
  perfil: null, metas: null, rotinas: [], treinos: [], ativo: null, diario: {}, pesos: {}, medidas: [],
  alimentos: [], refeicoes: [], exercicios: [], chat: [],
  plano: {}, compras: { ok: {}, extras: [] }, descarga: null, lembretes: null,
  cfg: { provedor: 'gemini', chaveGemini: '', chave: '', modelo: 'claude-opus-5-6' }, // só neste aparelho: nunca entra no backup
};
const BASE = ['perfil', 'metas', 'rotinas', 'pesos', 'medidas', 'alimentos', 'refeicoes', 'exercicios', 'plano', 'compras', 'descarga', 'lembretes'];
const NOVOS = () => ({ plano: {}, compras: { ok: {}, extras: [] }, descarga: null, lembretes: null });
export const noClaude = () => typeof window !== 'undefined' && !!window.claude?.use;
export const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const hoje = () => isoDe(new Date());

const ouvintes = new Set();
export const ouvir = (f) => { ouvintes.add(f); return () => ouvintes.delete(f); };
export const avisar = () => ouvintes.forEach((f) => f());

// ---------- Onde salva ----------

let banco;
function abrir() {
  return banco ||= new Promise((ok, erro) => {
    const r = indexedDB.open('treino-dieta', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('fotos', { keyPath: 'id' }); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => erro(r.error);
  });
}
async function idb(loja, modo, f) {
  const db = await abrir();
  return new Promise((ok, erro) => {
    const tx = db.transaction(loja, modo), r = f(tx.objectStore(loja));
    tx.oncomplete = () => ok(r?.result);
    tx.onerror = tx.onabort = () => erro(tx.error);
  });
}
const local = {
  async ler() {
    const db = await abrir();
    return new Promise((ok, erro) => {
      const o = {}, r = db.transaction('kv').objectStore('kv').openCursor();
      r.onsuccess = () => { const c = r.result; if (!c) return ok(o); o[c.key] = c.value; c.continue(); };
      r.onerror = () => erro(r.error);
    });
  },
  gravar: (k, v) => idb('kv', 'readwrite', (s) => (v == null ? s.delete(k) : s.put(v, k))),
};
export const fotos = {
  lista: async () => ((await idb('fotos', 'readonly', (s) => s.getAll())) || []).sort((a, b) => (a.data < b.data ? -1 : 1)),
  salvar: (f) => idb('fotos', 'readwrite', (s) => s.put(f)),
  apagar: (i) => idb('fotos', 'readwrite', (s) => s.delete(i)),
};

/** Dentro do Claude, os dados ficam no banco privado da própria página. */
function nuvem(db) {
  const col = db.collection('partes'), nome = (k) => k.replace(':', '_');
  return {
    async ler() {
      const snap = await col.get();
      if (snap.metadata?.fromCache) throw new Error('Sem conexão com os dados salvos');
      const o = {};
      snap.docs.forEach((d) => { o[d.id.replace('_', ':')] = JSON.parse(d.data().json); });
      return o;
    },
    gravar: (k, v) => (v == null ? col.doc(nome(k)).delete() : col.doc(nome(k)).set({ json: JSON.stringify(v) })),
  };
}

let destino = null;
const comPrazo = (p, ms) => Promise.race([p, new Promise((_, e) => setTimeout(() => e(new Error('Os dados demoraram demais para responder')), ms))]);

export async function carregar() {
  if (noClaude()) {
    const db = await comPrazo(window.claude.use('db'), 20000);
    if (!db) throw new Error('Esta página não conseguiu abrir os dados salvos');
    destino = nuvem(db);
  } else {
    destino = local;
    navigator.storage?.persist?.().catch(() => {});
  }
  aplicar(await comPrazo(destino.ler(), 20000));
}

function aplicar(o) {
  if (o.base) for (const k of BASE) if (o.base[k] !== undefined) S[k] = o.base[k];
  S.ativo = o.ativo || null;
  S.chat = o.chat || [];
  if (o.cfg) Object.assign(S.cfg, o.cfg, o.cfg.chave && !o.cfg.provedor ? { provedor: 'claude' } : {}); // quem já tinha chave do Claude continua nele
  S.treinos = []; S.diario = {};
  for (const [k, v] of Object.entries(o)) {
    if (k.startsWith('t:')) S.treinos.push(...v);
    if (k.startsWith('d:')) Object.assign(S.diario, v);
  }
  S.treinos.sort((a, b) => a.inicio - b.inicio);
}

function parte(k) {
  if (k === 'base') return Object.fromEntries(BASE.map((c) => [c, S[c]]));
  if (k.startsWith('t:')) return S.treinos.filter((t) => t.data.startsWith(k.slice(2)));
  if (k.startsWith('d:')) return Object.fromEntries(Object.entries(S.diario).filter(([d]) => d.startsWith(k.slice(2))));
  if (k === 'chat') return S.chat.slice(-60);
  return S[k];
}

// ---------- Gravação: uma de cada vez, sempre com o estado mais novo ----------

const pendentes = new Set();
let timer, rodando = false;
export const erroGravar = { msg: '' };

async function descarregar() {
  clearTimeout(timer);
  if (rodando || !destino) return;
  rodando = true;
  try {
    while (pendentes.size) {
      const k = pendentes.values().next().value;
      pendentes.delete(k);
      try { await destino.gravar(k, parte(k)); if (erroGravar.msg) { erroGravar.msg = ''; avisar(); } }
      catch (e) {
        pendentes.add(k);
        erroGravar.msg = 'Não consegui salvar. Vou tentar de novo em instantes.';
        avisar();
        timer = setTimeout(descarregar, 5000);
        break;
      }
    }
  } finally { rodando = false; }
}
/** Chame depois de mudar S, dizendo quais partes mudaram. */
export function salvar(...partes) {
  partes.forEach((p) => pendentes.add(p));
  clearTimeout(timer);
  timer = setTimeout(descarregar, noClaude() ? 500 : 80);
  avisar();
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden) descarregar(); });
  addEventListener('pagehide', descarregar);
}

// ---------- Ações usadas em mais de uma tela ----------

export const dia = (d) => (S.diario[d] ||= { itens: [] });
export function mudaDia(d, f) { const x = dia(d); x.itens ||= []; f(x); salvar('d:' + d.slice(0, 7)); }
export function lancar(d, ref, itens) {
  mudaDia(d, (x) => x.itens.push(...itens.map((i) => ({ id: id(), ref, fid: i.fid, nome: i.nome, q: i.q, kcal: i.kcal, p: i.p, c: i.c, g: i.g }))));
}
export function salvarTreino(t) {
  S.treinos = S.treinos.filter((x) => x.id !== t.id).concat(t).sort((a, b) => a.inicio - b.inicio);
  salvar('t:' + t.data.slice(0, 7));
}
export function apagarTreino(t) { S.treinos = S.treinos.filter((x) => x.id !== t.id); salvar('t:' + t.data.slice(0, 7)); }

// ---------- Backup ----------

const paraTexto = (b) => new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => erro(r.error); r.readAsDataURL(b); });
export async function exportar({ fotos: comFotos = true } = {}) {
  const o = { app: 'treino-dieta', versao: 1, quando: new Date().toISOString() };
  for (const k of [...BASE, 'treinos', 'diario', 'ativo', 'chat']) o[k] = S[k];
  if (!noClaude() && comFotos) o.fotos = await Promise.all((await fotos.lista()).map(async (f) => ({ ...f, blob: await paraTexto(f.blob) })));
  return JSON.stringify(o);
}
export async function importar(texto) {
  let o;
  try { o = JSON.parse(texto); } catch { throw new Error('Este arquivo não é um backup do app.'); }
  if (o?.app !== 'treino-dieta' || !o.perfil || !Array.isArray(o.treinos)) throw new Error('Este arquivo não é um backup do app.');
  const antigas = partesDeMes();
  Object.assign(S, NOVOS()); // backup antigo não tem estas partes
  for (const k of [...BASE, 'treinos', 'diario', 'ativo', 'chat']) if (o[k] !== undefined) S[k] = o[k];
  if (!noClaude()) for (const f of o.fotos || []) {
    const [cab, b64] = f.blob.split(',');
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    await fotos.salvar({ ...f, blob: new Blob([bytes], { type: cab.match(/data:([^;]+)/)?.[1] || 'image/jpeg' }) });
  }
  salvar('base', 'ativo', 'chat', ...new Set([...antigas, ...partesDeMes()]));
}
const partesDeMes = () => [...S.treinos.map((t) => 't:' + t.data.slice(0, 7)), ...Object.keys(S.diario).map((d) => 'd:' + d.slice(0, 7))];
export async function apagarTudo() {
  const ks = partesDeMes();
  Object.assign(S, { perfil: null, metas: null, rotinas: [], treinos: [], ativo: null, diario: {}, pesos: {}, medidas: [], alimentos: [], refeicoes: [], exercicios: [], chat: [], ...NOVOS() });
  if (!noClaude()) for (const f of await fotos.lista()) await fotos.apagar(f.id);
  salvar('base', 'ativo', 'chat', ...new Set(ks));
}
