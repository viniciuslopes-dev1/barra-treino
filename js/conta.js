// Conta e competição, no Supabase. Só saem do aparelho os pontos do dia, se treinou, o foguinho e a nota de força por músculo.
// A cópia completa dos dados é opcional e só o dono consegue ler. As regras de acesso estão em supabase/migrations.
import { S, hoje, ouvir, avisar, salvar, exportar, importar, noClaude } from './store.js';
import { somaDias, inicioSemana } from './calc.js';
import { pontosDoDia, foguinho } from './pontos.js';
import { niveis } from './niveis.js';
import { mapaEx } from './dados.js';

const URL_BASE = 'https://zpmowgmtlqtgrxnbzbda.supabase.co', CHAVE = 'sb_publishable_Tqp8pICAYjeuJos9DQ7avA_9MjlilkT'; // chave pública: quem protege os dados são as regras do banco
const SESSAO = 'barra-conta';
export const C = { id: null, perfil: null, turmas: [], sel: null, turma: null, erro: '', lendo: false };
const lib = () => import('../vendor/supabase.js');
let cli;
const cliente = async () => (cli ||= (await lib()).createClient(URL_BASE, CHAVE, { auth: { storageKey: SESSAO, detectSessionInUrl: false } }));

const ERROS = {
  nome: 'O nome precisa ter de 3 a 20 letras ou números.', senha: 'A senha precisa ter pelo menos 8 caracteres.', existe: 'Já existe alguém com esse nome. Tente outro.', codigo: 'Nome ou código de recuperação não confere.',
  limite: 'Muitas tentativas. Espere uma hora e tente de novo.', turma_cheia: 'Esta turma já tem 10 pessoas.', muitas_turmas: 'Você já está em 5 turmas. Saia de uma para entrar em outra.', sessao: 'Entre de novo na sua conta.',
};
const semRede = 'Sem conexão com o placar. Confira a internet e tente de novo.';
const traduz = (e) => { const m = e?.message || ''; const k = Object.keys(ERROS).find((x) => m === x || (x.includes('_') && m.includes(x))); return new Error(k ? ERROS[k] : /invalid login/i.test(m) ? 'Nome ou senha não confere.' : /failed to fetch|load failed|network/i.test(m) ? semRede : 'O placar não respondeu. Tente de novo.'); };
const ok = ({ data, error }) => { if (error) throw traduz(error); return data; };

async function funcao(corpo) {
  const c = await cliente(), { data: { session } } = await c.auth.getSession();
  let r;
  try { r = await fetch(`${URL_BASE}/functions/v1/conta`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: CHAVE, ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) }, body: JSON.stringify(corpo) }); } catch { throw new Error(semRede); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw traduz({ message: j.erro });
  return j;
}
const chaveNome = (n) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

// ---------- Conta ----------

async function abrirSessao(email, senha) { const c = await cliente(); ok(await c.auth.signInWithPassword({ email, password: senha })); await carregarConta(); }
export async function criarConta(nome, senha, cor) { const r = await funcao({ acao: 'criar', nome, senha, cor }); await abrirSessao(r.email, senha); return r.codigo; }
export const entrar = (nome, senha) => abrirSessao(`${chaveNome(nome)}@barra.invalid`, senha);
export async function recuperar(nome, codigo, senha) { const r = await funcao({ acao: 'recuperar', nome, codigo, senha }); await abrirSessao(r.email, senha); return r.codigo; }
const zera = () => { Object.assign(C, { id: null, perfil: null, turmas: [], sel: null, turma: null, erro: '' }); mandado = ''; S.cfg.copia = false; salvar('cfg'); };
export async function sair() { await (await cliente()).auth.signOut({ scope: 'local' }); zera(); avisar(); }
export async function apagarConta() { await funcao({ acao: 'apagar' }); await (await cliente()).auth.signOut({ scope: 'local' }).catch(() => {}); zera(); avisar(); }
export async function mudarCor(cor) { ok(await (await cliente()).from('perfis').update({ cor }).eq('id', C.id)); C.perfil.cor = cor; await lerTurma(); }

async function carregarConta() {
  const c = await cliente(), { data: { session } } = await c.auth.getSession();
  if (!session) { C.id = null; avisar(); return; }
  C.id = session.user.id;
  C.perfil = ok(await c.from('perfis').select('*').eq('id', C.id).single());
  await lerTurmas(); await publicar();
}
/** Abre a conta guardada no aparelho. Sem conta, não baixa nada nem fala com servidor. */
export async function iniciar() {
  if (noClaude() || !localStorage.getItem(SESSAO)) return;
  C.lendo = true;
  try { await carregarConta(); C.erro = ''; } catch (e) { C.erro = e.message; } finally { C.lendo = false; avisar(); }
}

// ---------- Turmas ----------

export async function lerTurmas() {
  C.turmas = ok(await (await cliente()).from('turmas').select('id,nome,codigo,inicio').order('inicio', { ascending: false }));
  if (!C.turmas.some((t) => t.id === C.sel)) C.sel = C.turmas[0]?.id || null;
  await lerTurma();
}
export async function lerTurma() {
  const t = C.turmas.find((x) => x.id === C.sel);
  if (!t) { C.turma = null; avisar(); return; }
  const c = await cliente(), seg = inicioSemana(hoje());
  const [m, sem, toq] = await Promise.all([
    c.from('membros').select('usuario,perfis(id,nome,cor,foguinho,foguinho_ate,recorde,escudos,musculos)').eq('turma', t.id), c.rpc('semanas', { p_turma: t.id }),
    c.from('toques').select('id,de,para,tipo,criado').eq('turma', t.id).order('criado', { ascending: false }).limit(6)]).then((l) => l.map(ok));
  const dias = ok(await c.from('dias').select('usuario,dia,pontos,treinou').in('usuario', m.map((x) => x.usuario)).gte('dia', seg));
  if (C.sel !== t.id) return;
  C.turma = { ...t, membros: m.map((x) => x.perfis), dias, semanas: sem, toques: toq };
  avisar();
}
export async function escolherTurma(id) { C.sel = id; C.turma = null; avisar(); await lerTurma(); }
export async function criarTurma(nome) { C.sel = ok(await (await cliente()).rpc('criar_turma', { p_nome: nome.slice(0, 30) })); await publicar(true); await lerTurmas(); }
export async function entrarTurma(codigo) { const id = ok(await (await cliente()).rpc('entrar_turma', { p_codigo: codigo })); if (!id) throw new Error('Não achei turma com esse código.'); C.sel = id; await publicar(true); await lerTurmas(); }
export async function sairTurma(id) { ok(await (await cliente()).from('membros').delete().eq('turma', id).eq('usuario', C.id)); C.sel = null; await lerTurmas(); }
export async function tocar(para, tipo) { ok(await (await cliente()).from('toques').insert({ turma: C.sel, para, tipo })); await lerTurma(); }

// ---------- Publicar pontos ----------

let mandado = '', timer, copiaTimer, enviando = null;
export async function publicar(forca) {
  if (!C.id || !S.metas) return;
  while (enviando) await enviando.catch(() => {});
  const h = hoje(), f = foguinho(S, h), nv = niveis(S, mapaEx()).musculos;
  const ja = (S.cfg.enviados ||= {}), linhas = [0, 1, 2].map((i) => somaDias(h, -i)).map((d) => { const p = pontosDoDia(S, d); return { usuario: C.id, dia: d, pontos: p.total, treinou: p.treinou }; }).filter((x) => x.pontos > 0 || ja[x.dia]); // aparelho sem registro não zera o que outro já mandou
  if (!linhas.length && !f.recorde) return;
  const eu = { foguinho: f.n, foguinho_ate: f.ate, recorde: Math.max(f.recorde, C.perfil?.recorde || 0), escudos: f.escudos, musculos: Object.fromEntries(Object.entries(nv).map(([k, v]) => [k, v.nota])) };
  const tudo = JSON.stringify([linhas, eu]);
  if (tudo === mandado && !forca) return;
  enviando = (async () => {
    const c = await cliente();
    if (linhas.length) ok(await c.from('dias').upsert(linhas)); S.cfg.enviados = Object.fromEntries(linhas.map((x) => [x.dia, 1])); ok(await c.from('perfis').update(eu).eq('id', C.id));
    mandado = tudo; Object.assign(C.perfil, eu); C.erro = ''; salvar('cfg');
  })();
  try { await enviando; } finally { enviando = null; }
}

// ---------- Cópia dos dados ----------

let copiado = '';
export async function copiar() {
  const d = await exportar({ fotos: false }), sem = d.replace(/"quando":"[^"]+",/, '');
  if (sem === copiado) return;
  ok(await (await cliente()).from('copias').upsert({ usuario: C.id, dados: d, quando: new Date().toISOString() }));
  copiado = sem;
}
export async function ligarCopia(on) { if (on) await copiar(); else { ok(await (await cliente()).from('copias').delete().eq('usuario', C.id)); copiado = ''; } S.cfg.copia = on; salvar('cfg'); }
export const quandoCopia = async () => ok(await (await cliente()).from('copias').select('quando').eq('usuario', C.id).maybeSingle())?.quando || null;
export async function restaurar() { const r = ok(await (await cliente()).from('copias').select('dados').eq('usuario', C.id).maybeSingle()); if (!r) throw new Error('Esta conta não tem cópia guardada.'); await importar(r.dados); S.cfg.copia = true; salvar('cfg'); }

if (typeof document !== 'undefined') {
  const quieto = (p) => p.catch((e) => { C.erro = e.message; });
  ouvir(() => {
    if (!C.id || !S.metas) return;
    clearTimeout(timer); timer = setTimeout(() => quieto(publicar().then(() => undefined)), 2500);
    if (S.cfg.copia) { clearTimeout(copiaTimer); copiaTimer = setTimeout(() => quieto(copiar()), 20000); }
  });
  const volta = () => { if (document.hidden) return; if (C.id) quieto(publicar().then(lerTurma)); else iniciar(); };
  document.addEventListener('visibilitychange', volta); addEventListener('online', volta);
}
