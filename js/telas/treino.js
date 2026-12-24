import { html, useState, Topo, useEffect, useRef, Folha, Num, Texto, Opcoes, Confirma, Ic, Demo, Corpo, aviso, mil, n1, dataCurta, relogio, lerNum, Vazio } from '../ui.js';
import * as C from '../calc.js';
import { S, hoje, salvar, salvarTreino, apagarTreino, id } from '../store.js';
import { buscarEx, ex, histEx, mapaEx } from '../dados.js';
import { NOMES } from '../insights.js';
import { niveis, subiu } from '../niveis.js';
import { Subiu } from './nivel.js';
import { Barra, letraFicha } from '../barra.js';

const PADRAO = { series: 3, min: 8, max: 12, desc: 90, inc: 2.5, obs: '' };
const EQ = { barra: 'barra', halteres: 'halteres', polia: 'polia', maquina: 'máquina', corpo: 'peso do corpo', outro: '' };
const sub = (e) => [NOMES[e.musculo] || e.musculo, EQ[e.eq]].filter(Boolean).join(', ');

const vazia = (t) => ({ kg: null, reps: null, rir: null, ok: false, ...(t ? { t } : {}) });
export function novoTreino(r) {
  const leve = C.emLeve(S.descarga, hoje());
  S.ativo = { id: id(), rotina: r?.id || null, nome: r?.nome || 'Treino livre', data: hoje(), inicio: Date.now(), ...(leve ? { leve: 1 } : {}), itens: (r?.itens || []).map((i) => montar(i, leve)) };
  salvar('ativo');
}
/** Séries da ficha viram séries do dia: aquecimento, normais e a técnica da última. Semana leve corta séries e técnica. */
function montar(i, leve) {
  const n = leve ? C.seriesLeve(i.series) : i.series, sets = [...Array.from({ length: i.aq || 0 }, () => vazia('A')), ...Array.from({ length: n }, () => vazia())];
  if (!leve && i.tec === 'F') sets[sets.length - 1].t = 'F';
  if (!leve && i.tec === 'D') sets.push(vazia('D'));
  return { ...i, sets };
}

// ---------- Lista de fichas ----------

const nomeSet = (s) => `${s.t || ''}${s.t ? ' ' : ''}${s.kg ? `${n1(s.kg)} kg x ` : ''}${s.reps}`;
let acabou = null; // treino recém-salvo, para a tela de resumo

export function Treino({ ir, iniciar, opt }) {
  const [ed, setEd] = useState(opt?.nova ? { nome: '', itens: [] } : null), [ver, setVer] = useState(null), [fim, setFim] = useState(acabou), [leve, setLeve] = useState(false), [tudo, setTudo] = useState(false), h = hoje(); acabou = null;
  const de7 = C.somaDias(h, -6), ult = [...S.treinos].reverse().slice(0, tudo ? 60 : 5), sem = S.treinos.filter((t) => t.data >= de7), series = C.seriesPorMusculo(S.treinos, mapaEx(), de7, h), nSer = sem.reduce((s, t) => s + t.itens.reduce((a, i) => a + C.contaSeries(i), 0), 0), em = C.emLeve(S.descarga, h);
  const semanas = Array.from({ length: 8 }, (_, k) => { const i = C.somaDias(C.inicioSemana(h), 7 * (k - 7)), l = S.treinos.filter((t) => t.data >= i && t.data <= C.somaDias(i, 6)); return { i, n: l.length, v: l.reduce((a, t) => a + C.volumeTreino(t), 0) }; }), maior = Math.max(1, ...semanas.map((x) => x.v)), agora = semanas[7];
  const idx = (r) => S.rotinas.indexOf(r), prox = S.ativo ? null : C.proximaRotina(S.rotinas, S.treinos), resto = S.rotinas.filter((r) => r !== prox), nomes = (r) => r.itens.map((i) => ex(i.ex).nome);
  const quando = (r) => { const u = [...S.treinos].reverse().find((t) => t.rotina === r.id); return u ? `última em ${dataCurta(u.data)}` : 'ainda não treinou'; };
  return html`<main><${Topo} titulo="Treino" sub=${S.treinos.length ? `${mil(agora.v)} kg levantados nesta semana` : ''} ir=${ir} baixo=${S.treinos.length > 0 && html`<${Barra} rotulo="Carga levantada nas últimas 8 semanas" itens=${semanas.map((x, k) => ({ v: x.v / maior, tipo: k === 7 ? 'tr' : '', hj: k === 7, rot: k === 7 ? 'agora' : `${C.deIso(x.i).getDate()}/${C.deIso(x.i).getMonth() + 1}`, aria: `Semana de ${dataCurta(x.i)}: ${mil(x.v)} kg em ${x.n} ${x.n === 1 ? 'treino' : 'treinos'}` }))} />`}><button class="redondo" aria-label="Nova ficha" onClick=${() => setEd({ nome: '', itens: [] })}><${Ic} n="mais" t="24" /></button><//>
    ${S.ativo && (() => { const [l, n] = letraFicha(S.ativo.nome, S.rotinas.findIndex((r) => r.id === S.ativo.rotina)); return html`<section class=${'painel' + (l ? ' com-letra' : '')}>${l && html`<span class="letrona" aria-hidden="true">${l}</span>`}<div><p>Treino em andamento</p><h2>${n}</h2></div><button class="bt" onClick=${() => ir('sessao')}>Continuar</button></section>`; })()}
    ${prox && (() => { const [l, n] = letraFicha(prox.nome, idx(prox)); return html`<section class="painel com-letra ficha"><span class="letrona" aria-hidden="true">${l}</span><div><p>Próxima ficha, uns ${C.duracao(prox)} min</p><h2>${n}</h2><ul>${prox.itens.slice(0, 6).map((i) => html`<li><b>${i.series}x</b>${ex(i.ex).nome}</li>`)}${prox.itens.length > 6 && html`<li>e mais ${prox.itens.length - 6}</li>`}</ul></div><button class="redondo" aria-label=${`Editar ${prox.nome}`} onClick=${() => setEd(prox)}><${Ic} n="pontos" t="24" /></button><button class="bt" disabled=${!prox.itens.length} onClick=${() => iniciar(prox)}>Treinar</button></section>`; })()}
    <div class="miolo">
    ${!S.rotinas.length && html`<section class="cx"><${Vazio} titulo="Monte sua primeira ficha" texto="Escolha os exercícios, as séries e a faixa de repetições. O app sugere a carga a partir do seu último treino." /><div class="acoes"><button class=${'bt' + (S.ativo ? ' fraco' : '')} onClick=${() => setEd({ nome: '', itens: [] })}>Nova ficha</button><button class="bt fraco" onClick=${() => ir('coach', { texto: 'Monte uma ficha para mim' })}>Ficha com IA</button></div>${!S.ativo && html`<button class="link" onClick=${() => iniciar(null)}>Treinar sem ficha</button>`}</section>`}
    ${resto.length > 0 && html`<section class="outras"><h2>${prox ? 'Outras fichas' : 'Fichas'}</h2>${resto.map((r) => { const [l, n] = letraFicha(r.nome, idx(r)); return html`<div class="ficha linha-ficha" key=${r.id}><button class="nu" aria-label=${`Editar ${r.nome}`} onClick=${() => setEd(r)}><b aria-hidden="true">${l}</b><span>${n}<small>${nomes(r).length} exercícios, ${quando(r)}</small></span></button>${!S.ativo && html`<button class="bt peq" disabled=${!r.itens.length} onClick=${() => iniciar(r)}>Treinar</button>`}</div>`; })}</section>`}
    ${S.rotinas.length > 0 && html`<div class=${S.ativo ? '' : 'acoes'}><button class="bt fraco nu" onClick=${() => ir('coach', { texto: 'Monte uma ficha para mim' })}>Ficha com IA</button>${!S.ativo && html`<button class="bt fraco" onClick=${() => iniciar(null)}>Treino livre</button>`}</div>`}
    ${S.treinos.length > 0 && html`<section class="cx"><h2>Últimos 7 dias</h2><div class="semana-treino"><${Corpo} series=${series} rotulo="Músculos treinados nos últimos 7 dias" /><dl><div><dt>Treinos</dt><dd>${sem.length}</dd></div><div><dt>Séries</dt><dd>${nSer}</dd></div><div><dt>Carga</dt><dd>${mil(sem.reduce((s, t) => s + C.volumeTreino(t), 0))}<small> kg</small></dd></div></dl></div>
      <p class="tons"><span><i style="background:var(--mapa1)" />até 4 séries</span><span><i style="background:var(--mapa2)" />5 a 9</span><span><i style="background:var(--mapa3)" />10 ou mais</span></p></section>`}
    ${S.treinos.length > 0 && html`<section class="cx leve"><${Ic} n="leve" t="26" f /><div><h3>${em ? 'Semana leve em andamento' : S.descarga?.inicio > h ? 'Semana leve marcada' : 'Semana leve'}</h3><p>${em ? `Vai até ${dataCurta(S.descarga.fim)}` : S.descarga?.inicio > h ? `Começa em ${dataCurta(S.descarga.inicio)}` : 'Menos séries e carga para recuperar'}</p></div><button class="bt fraco peq" onClick=${() => setLeve(true)}>${em || S.descarga?.inicio > h ? 'Mudar' : 'Programar'}</button></section>`}
    ${ult.length > 0 && html`<section class="cx historico"><h2>Histórico</h2>${ult.map((t) => { const d = C.deIso(t.data); return html`<button class="item" key=${t.id} onClick=${() => setVer(t)}><span class="dia"><b>${d.getDate()}</b>${d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span><span>${t.nome}<small>${Math.max(1, Math.round((t.fim - t.inicio) / 60000))} min, ${mil(C.volumeTreino(t))} kg${t.leve ? ', leve' : ''}</small></span><${Ic} n="dir" t="16" /></button>`; })}</section>${!tudo && S.treinos.length > 5 && html`<button class="link" onClick=${() => setTudo(true)}>Ver todos</button>`}`}</div>
    ${ed && html`<${Editor} r=${ed} fechar=${() => setEd(null)} />`}${leve && html`<${FolhaLeve} fechar=${() => setLeve(false)} />`}
    ${fim && html`<${Resumo} t=${fim.t} rec=${fim.rec} nv=${fim.nv} fechar=${() => setFim(null)} />`}
    ${ver && html`<${Folha} titulo=${ver.nome} fechar=${() => setVer(null)}><p class="nota">${dataCurta(ver.data)}, ${Math.max(1, Math.round((ver.fim - ver.inicio) / 60000))} min, ${mil(C.volumeTreino(ver))} kg</p>${ver.itens.map((i) => html`<div class="montar"><${Demo} e=${ex(i.ex)} /><span>${ex(i.ex).nome}<small>${i.sets.map(nomeSet).join(', ')}</small></span></div>`)}
      <button class="link perigo" onClick=${() => { apagarTreino(ver); setVer(null); aviso('Treino apagado', () => salvarTreino(ver)); }}>Apagar este treino</button><//>`}</main>`;
}
function Resumo({ t, rec, nv, fechar }) {
  const s = C.seriesPorMusculo([t], mapaEx(), t.data, t.data);
  return html`<${Folha} titulo="Treino salvo" fechar=${fechar} rodape=${html`<button class="bt" onClick=${fechar}>Fechar</button>`}><div class="fim-treino"><${Corpo} series=${s} rotulo="Músculos deste treino" />
    <div class="fatos" style="width:100%"><div class="fato"><span>Tempo</span><b>${Math.max(1, Math.round((t.fim - t.inicio) / 60000))} min</b></div><div class="fato"><span>Séries</span><b>${t.itens.reduce((a, i) => a + C.contaSeries(i), 0)}</b></div><div class="fato"><span>Carga</span><b>${mil(C.volumeTreino(t))} kg</b></div></div>
    ${nv.l.length > 0 && html`<h3>${nv.l.length === 1 ? 'Um músculo subiu de nível' : `${nv.l.length} músculos subiram de nível`}</h3><${Subiu} l=${nv.l} m=${nv.m} />`}
    ${rec.length > 0 && html`<ul>${rec.map((r) => html`<li><${Ic} n="trofeu" t="20" f /><span>Recorde em ${r.nome}</span><b>${r.txt}</b></li>`)}</ul>`}</div><//>`;
}
export function FolhaLeve({ fechar }) {
  const h = hoje(), prox = C.somaDias(C.inicioSemana(h), 7), at = S.descarga && S.descarga.fim >= h, n = C.semanasPesadas(S.treinos, h);
  const marca = (i) => { S.descarga = { inicio: i, fim: C.somaDias(i, 6) }; salvar('base'); aviso(`Semana leve até ${dataCurta(S.descarga.fim)}`); fechar(); };
  return html`<${Folha} titulo="Semana leve" fechar=${fechar}><p>Por 7 dias as fichas abrem com 60% das séries e 85% da carga, sem drop-set e sem falha. Seu histórico de progressão não muda.</p><p class="nota">${n ? `Você vem de ${n} ${n === 1 ? 'semana cheia' : 'semanas cheias seguidas'}. ` : ''}A cada 6 a 8 semanas pesadas costuma valer a pena, principalmente comendo menos do que gasta.</p>
    ${at ? html`<button class="bt fraco" onClick=${() => { S.descarga = null; salvar('base'); aviso('Semana leve cancelada'); fechar(); }}>Cancelar a semana leve</button>` : html`<button class="bt" onClick=${() => marca(h)}>Começar hoje</button><button class="bt fraco" onClick=${() => marca(prox)}>Começar na segunda, ${dataCurta(prox)}</button>`}<//>`;
}

// ---------- Montador ----------

function Editor({ r, fechar }) {
  const [nome, setNome] = useState(r.nome), [itens, setItens] = useState(r.itens.map((i) => ({ ...i }))), [esc, setEsc] = useState(false), [aj, setAj] = useState(null), [ap, setAp] = useState(false);
  const move = (k, d) => { const n = [...itens]; [n[k], n[k + d]] = [n[k + d], n[k]]; setItens(n); };
  const guardar = () => { const x = S.rotinas.find((y) => y.id === r.id), v = { nome: nome.trim(), itens }; if (x) Object.assign(x, v); else S.rotinas.push({ id: id(), ...v }); salvar('base'); aviso('Ficha salva'); fechar(); };
  const series = {}; itens.forEach((i) => { const m = ex(i.ex).musculo; series[m] = (series[m] || 0) + i.series; });
  return html`<${Folha} titulo=${r.id ? 'Editar ficha' : 'Nova ficha'} fechar=${fechar} rodape=${html`<button class="bt" disabled=${!nome.trim() || !itens.length} onClick=${guardar}>Salvar ficha</button>`}>
    <${Texto} id="nome-ficha" rotulo="Nome" ph="A: peito e tríceps" valor=${nome} mudar=${setNome} />
    ${itens.length > 0 && html`<p class="nota">Séries: ${Object.entries(series).map(([m, n]) => `${(NOMES[m] || m).toLowerCase()} ${n}`).join(', ')}</p>`}
    ${itens.map((i, k) => { const e = ex(i.ex); return html`<div class="montar" key=${i.ex + k}><${Demo} e=${e} /><button class="nu" onClick=${() => setAj(k)}><span>${e.nome}<small>${i.series} x ${i.min} a ${i.max}, descanso ${relogio(i.desc)}${i.aq ? `, ${i.aq} de aquecimento` : ''}${i.tec === 'D' ? ', drop no fim' : i.tec === 'F' ? ', falha no fim' : ''}</small></span></button>
      <span class="ordem"><button aria-label=${`Subir ${e.nome}`} disabled=${!k} onClick=${() => move(k, -1)}><${Ic} n="cima" t="18" /></button><button aria-label=${`Descer ${e.nome}`} disabled=${k === itens.length - 1} onClick=${() => move(k, 1)}><${Ic} n="baixo" t="18" /></button></span></div>${k < itens.length - 1 && html`<button class="ligar" aria-pressed=${!!i.bi} onClick=${() => setItens(itens.map((x, q) => (q === k ? { ...x, bi: !x.bi } : x)))}><${Ic} n="elo" t="16" />${i.bi ? 'Em bi-set, sem descanso entre eles' : 'Juntar em bi-set'}</button>`}`; })}
    <button class="bt fraco" onClick=${() => setEsc(true)}>Adicionar exercício</button>
    ${r.id && html`<button class="link perigo" onClick=${() => setAp(true)}>Apagar ficha</button>`}
    ${esc && html`<${Escolher} ja=${itens.map((i) => i.ex)} fechar=${() => setEsc(false)} ok=${(e) => { setItens((l) => [...l, { ex: e.id, ...PADRAO, ...(e.eq === 'corpo' ? { inc: 2.5 } : {}) }]); aviso(`${e.nome} na ficha`); }} varios />`}
    ${aj != null && html`<${Ajuste} i=${itens[aj]} fechar=${() => setAj(null)} ok=${(v) => { setItens(itens.map((x, k) => (k === aj ? v : x))); setAj(null); }} tirar=${() => { setItens(itens.filter((_, k) => k !== aj)); setAj(null); }} />`}
    ${ap && html`<${Confirma} titulo="Apagar esta ficha?" texto="Os treinos que você já fez com ela continuam no histórico." acao="Apagar ficha" fechar=${() => setAp(false)} fazer=${() => { S.rotinas = S.rotinas.filter((x) => x.id !== r.id); salvar('base'); fechar(); }} />`}<//>`;
}
function Ajuste({ i, ok, tirar, fechar }) {
  const [v, setV] = useState({ ...i }), m = (k) => (x) => setV({ ...v, [k]: x }), bom = v.series >= 1 && v.series <= 12 && v.min >= 1 && v.max >= v.min && v.desc != null, int = (x) => Math.round(x);
  return html`<${Folha} titulo=${ex(i.ex).nome} fechar=${fechar} rodape=${html`<button class="bt" disabled=${!bom} onClick=${() => ok({ ...v, series: int(v.series), min: int(v.min), max: int(v.max), inc: v.inc || 2.5 })}>Pronto</button>`}>
    <${Demo} e=${ex(i.ex)} grande /><div class="tripla"><${Num} rotulo="Séries" valor=${v.series} mudar=${m('series')} /><${Num} rotulo="Rep. mín." valor=${v.min} mudar=${m('min')} /><${Num} rotulo="Rep. máx." valor=${v.max} mudar=${m('max')} /></div>
    <div class="dupla"><${Num} rotulo="Descanso" un="s" valor=${v.desc} mudar=${m('desc')} /><${Num} rotulo="Subir de quanto" un="kg" valor=${v.inc} mudar=${m('inc')} /></div>
    <${Opcoes} rotulo="Séries de aquecimento antes" valor=${v.aq || 0} mudar=${m('aq')} ops=${[[0, 'Nenhuma'], [1, '1'], [2, '2'], [3, '3']]} />
    <${Opcoes} rotulo="Última série" valor=${v.tec || ''} mudar=${m('tec')} ops=${[['', 'Normal'], ['D', 'Drop-set'], ['F', 'Até a falha']]} />
    <${Texto} rotulo="Observação" ph="Banco no furo 4" valor=${v.obs} mudar=${m('obs')} /><button class="link perigo" onClick=${tirar}>Tirar da ficha</button><//>`;
}
function Escolher({ ok, fechar, varios, ja = [] }) {
  const [b, setB] = useState(''), [m, setM] = useState(''), [novo, setNovo] = useState(false), [add, setAdd] = useState(ja), res = buscarEx(b, m || undefined).slice(0, 60);
  const usar = (e) => { ok(e); if (varios) setAdd([...add, e.id]); else fechar(); };
  return html`<${Folha} cheia titulo="Escolher exercício" fechar=${fechar} rodape=${varios && html`<button class="bt" onClick=${fechar}>Concluir</button>`}>
    <label class="busca"><${Ic} n="busca" /><input id="busca-ex" type="search" placeholder="Supino, remada, leg press..." aria-label="Buscar exercício" value=${b} onInput=${(e) => setB(e.target.value)} /></label>
    <div class="fichas rolar">${Object.entries(NOMES).map(([k, n]) => html`<button aria-pressed=${m === k} onClick=${() => setM(m === k ? '' : k)}>${n}</button>`)}</div>
    ${res.map((e) => html`<button class="montar" key=${e.id} onClick=${() => usar(e)}><${Demo} e=${e} /><span>${e.nome}<small>${sub(e)}</small></span><${Ic} n=${add.includes(e.id) ? 'ok' : 'mais'} /></button>`)}
    ${!res.length && html`<${Vazio} titulo="Não achei esse exercício" texto="Cadastre com o nome que você usa na sua academia." />`}
    <button class="bt fraco" onClick=${() => setNovo(true)}>Cadastrar exercício</button>
    ${novo && html`<${NovoEx} nome=${b} mus=${m} fechar=${() => setNovo(false)} ok=${(e) => { setNovo(false); usar(e); }} />`}<//>`;
}
function NovoEx({ nome, mus, ok, fechar }) {
  const [n, setN] = useState(nome), [m, setM] = useState(mus);
  return html`<${Folha} titulo="Cadastrar exercício" fechar=${fechar} rodape=${html`<button class="bt" disabled=${!n.trim() || !m} onClick=${() => { const e = { id: 'x' + id(), nome: n.trim(), musculo: m, sec: [], eq: 'outro', proprio: 1 }; S.exercicios.push(e); salvar('base'); ok(e); }}>Salvar exercício</button>`}>
    <${Texto} rotulo="Nome" valor=${n} mudar=${setN} /><p class="rot">Músculo principal</p><div class="fichas">${Object.entries(NOMES).map(([k, x]) => html`<button aria-pressed=${m === k} onClick=${() => setM(k)}>${x}</button>`)}</div><//>`;
}

// ---------- Treino acontecendo ----------

const nSeries = (n) => `${n} ${n === 1 ? 'série' : 'séries'}`;
/** Valores que entram se a série for marcada em branco: a série anterior do mesmo tipo hoje, depois a sugestão. */
function padrao(i, n, sug) {
  const s = i.sets[n], corpo = ex(i.ex).eq === 'corpo', antes = i.sets.slice(0, n).reverse(), nor = antes.find((x) => x.ok && x.t !== 'A' && x.t !== 'D'), base = nor?.kg ?? i.sets.find((x) => !x.t && x.kg)?.kg ?? sug?.kg ?? (corpo ? 0 : null);
  if (s.t === 'A') return corpo ? { kg: 0, reps: 8 } : C.aquecimento(i.sets.filter((x) => x.t === 'A').length, i.sets.slice(0, n).filter((x) => x.t === 'A').length, base);
  if (s.t === 'D') { const u = antes.find((x) => x.ok)?.kg ?? base; return { kg: u > 0 ? Math.round((u * 0.8) / 2.5) * 2.5 : u, reps: i.min }; }
  return { kg: base, reps: sug?.reps ?? nor?.reps ?? i.min };
}
const sugere = (i, h, leve) => { const s = C.sugestao(i, h); if (!s || !leve) return s; const u = h[h.length - 1], kg = C.cargaLeve(Math.max(...u.sets.map((x) => x.kg))); return { kg, reps: i.min, texto: kg > 0 ? `Semana leve: ${n1(kg)} kg e pare longe da falha` : 'Semana leve: pare longe da falha' }; };

let audio;
function apito() {
  if (!audio) return;
  audio.resume?.();
  [0, 0.25, 0.5].forEach((t, k) => { const o = audio.createOscillator(), g = audio.createGain(), q = audio.currentTime + t; o.frequency.value = k === 2 ? 1175 : 880; o.connect(g); g.connect(audio.destination); g.gain.setValueAtTime(0.25, q); g.gain.exponentialRampToValueAtTime(0.001, q + 0.2); o.start(q); o.stop(q + 0.22); });
}
export function Sessao({ sair }) {
  const a = S.ativo, [, bate] = useState(0), [f, setF] = useState(null), tocou = useRef(a?.fimDesc && a.fimDesc < Date.now() ? a.fimDesc : 0);
  useEffect(() => {
    let trava; const acende = async () => { try { if (!document.hidden) trava = await navigator.wakeLock?.request('screen'); } catch {} };
    acende(); document.addEventListener('visibilitychange', acende);
    const t = setInterval(() => { const x = S.ativo; if (x?.fimDesc && x.fimDesc <= Date.now() && tocou.current !== x.fimDesc) { tocou.current = x.fimDesc; apito(); } bate((n) => n + 1); }, 500);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', acende); trava?.release?.().catch(() => {}); };
  }, []);
  if (!a) return null;
  const grava = () => salvar('ativo'), falta = a.fimDesc ? Math.ceil((a.fimDesc - Date.now()) / 1000) : null;
  const total = a.itens.reduce((s, i) => s + i.sets.length, 0), prontas = a.itens.reduce((s, i) => s + i.sets.filter((x) => x.ok).length, 0);
  /** Depois de marcar: drop vem sem descanso; no bi-set, passa para o parceiro e só descansa no fim da volta. */
  const seguir = (i, s) => {
    const k = a.itens.indexOf(i), [ini, fim] = C.grupo(a.itens, k), volta = i.sets.filter((x) => x.t !== 'A').indexOf(s);
    a.agora = null;
    if (i.sets[i.sets.indexOf(s) + 1]?.t === 'D') { a.fimDesc = null; a.agora = 'Drop: baixe a carga e siga'; return; }
    const par = s.t !== 'A' && s.t !== 'D' && a.itens.slice(k + 1, fim + 1).find((x) => { const q = x.sets.filter((y) => y.t !== 'A')[volta]; return q && !q.ok; });
    if (par) { a.fimDesc = null; a.agora = `Agora: ${ex(par.ex).nome}`; document.getElementById(`ex-${a.itens.indexOf(par)}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    const desc = s.t === 'A' ? Math.min(60, i.desc) : fim > ini ? a.itens[fim].desc : i.desc;
    a.fimDesc = desc ? Date.now() + desc * 1000 : null; a.durDesc = desc;
  };
  const marcar = (i, s, sug) => {
    audio ||= window.AudioContext && new AudioContext();
    if (s.ok) { s.ok = false; return grava(); }
    const pd = padrao(i, i.sets.indexOf(s), sug);
    if ((s.kg ?? pd.kg) == null) return aviso('Digite a carga desta série. Sem peso, ponha 0.');
    s.kg = s.kg ?? pd.kg; s.reps = s.reps ?? pd.reps; s.ok = true; a.foco = a.itens.indexOf(i); seguir(i, s);
    if (s.t !== 'A' && !a.leve) {
      const h = histEx(i.ex), antes = Math.max(0, ...h.map((x) => x.melhor.v), ...C.feitas(i).filter((x) => x !== s).map((x) => C.melhorSet([x]).v));
      if (h.length && C.melhorSet([s]).v > antes + 1e-6) { const nome = ex(i.ex).nome, txt = nomeSet({ ...s, t: '' }); a.rec = (a.rec || []).filter((r) => r.nome !== nome).concat({ nome, txt }); aviso(`Recorde em ${nome}: ${txt}`); }
    }
    grava();
  };
  const terminar = () => { const t = { id: a.id, rotina: a.rotina, nome: a.nome, data: a.data, inicio: a.inicio, fim: Date.now(), ...(a.leve ? { leve: 1 } : {}), itens: a.itens.map(({ ex: e, sets }) => ({ ex: e, sets: sets.filter((s) => s.ok && s.reps > 0) })).filter((i) => i.sets.length) }; if (t.itens.length) { const antes = niveis(S, mapaEx()); salvarTreino(t); const agora = niveis(S, mapaEx()); acabou = { t, rec: a.rec || [], nv: { l: subiu(antes, agora), m: agora.musculos } }; } S.ativo = null; salvar('ativo'); sair(); if (!t.itens.length) aviso('Treino descartado'); };
  const bloco = (i, k) => { const e = ex(i.ex), h = histEx(i.ex), u = h[h.length - 1], sug = sugere(i, h, a.leve); let n = 0, v = 0; return html`<section class="exec" id=${`ex-${k}`} key=${i.ex + k}>
      <header><button class="nu" aria-label=${`Ver ${e.nome}`} onClick=${() => setF({ ver: i })}><${Demo} e=${e} /></button><div><h2>${e.nome}</h2><p>${i.min === i.max ? i.min : `${i.min} a ${i.max}`} reps${i.desc ? `, ${relogio(i.desc)} de descanso` : ''}</p></div><button class="redondo" aria-label=${`Opções de ${e.nome}`} onClick=${() => setF({ ver: i })}><${Ic} n="pontos" /></button></header>
      ${sug && html`<p class=${'sug' + (sug.sobe ? ' sobe' : '')}>${sug.sobe && html`<${Ic} n="sobe" t="17" />`}${sug.texto}</p>`}${i.obs && html`<p class="nota">${i.obs}</p>`}
      <div class="grade-sets"><div class="cabeca"><span>Série</span><span>Anterior</span><span>kg</span><span>Reps</span><span>RIR</span><span /></div>${i.sets.map((s, q) => { const normal = s.t !== 'A' && s.t !== 'D'; if (normal) n++; const ant = normal ? u?.sets.filter((x) => x.t !== 'D')[v++] : null; return html`<${Serie} key=${q} q=${q} rot=${s.t || n} ord=${q + 1} ant=${ant} s=${s} sug=${sug} i=${i} nome=${e.nome} tipo=${() => setF({ set: s, i })} marcar=${() => marcar(i, s, sug)} grava=${grava} />`; })}</div>
      <div class="acoes finas"><button onClick=${() => { i.sets.push(vazia()); grava(); }}><${Ic} n="mais" t="15" />Série</button>${e.eq === 'barra' && html`<button onClick=${() => setF({ anilha: i.sets.find((x) => !x.ok && x.kg)?.kg || sug?.kg || u?.melhor.kg || 60 })}><${Ic} n="treino" t="17" />Anilhas</button>`}</div></section>`; };
  /** Série da vez: aquecimentos primeiro; no bi-set, uma volta de cada vez. Fica no último exercício mexido até ele acabar. */
  const daVez = () => {
    const grupos = []; for (let k = 0; k < a.itens.length;) { const [ini, fim] = C.grupo(a.itens, k); grupos.push([ini, fim]); k = fim + 1; }
    const aberto = ([ini, fim]) => a.itens.slice(ini, fim + 1).some((i) => i.sets.some((s) => !s.ok)), g = grupos.find((x) => a.foco >= x[0] && a.foco <= x[1] && aberto(x)) || grupos.find(aberto);
    if (!g) return null;
    const l = a.itens.slice(g[0], g[1] + 1), aq = l.find((i) => i.sets.some((s) => s.t === 'A' && !s.ok));
    if (aq) return { i: aq, s: aq.sets.find((s) => s.t === 'A' && !s.ok) };
    return l.map((i) => { const n = i.sets.filter((s) => s.t !== 'A'), v = n.findIndex((s) => !s.ok), drop = v > 0 && n[v].t === 'D' && n[v - 1].ok; return { i, s: n[v], v: v < 0 ? 1e6 : drop ? -1 : v }; }).sort((x, y) => x.v - y.v)[0];
  };
  const vez = daVez();
  const blocos = []; for (let k = 0; k < a.itens.length;) { const [ini, fim] = C.grupo(a.itens, k), l = a.itens.slice(ini, fim + 1); blocos.push(l.length > 1 ? html`<section class="junto" key=${'g' + ini}><p><${Ic} n="elo" t="16" />${l.length === 2 ? 'Bi-set' : l.length === 3 ? 'Tri-set' : 'Circuito'}</p>${l.map((i, q) => bloco(i, ini + q))}</section>` : bloco(l[0], ini)); k = fim + 1; }
  return html`<main class="sessao"><header class="cab fixo"><button class="redondo" aria-label="Voltar sem encerrar" onClick=${sair}><${Ic} n="baixo" /></button><div><h1>${a.nome}</h1><p>${relogio((Date.now() - a.inicio) / 1000)}${total ? `, ${prontas} de ${total}` : ''}${a.leve ? ', semana leve' : ''}</p></div><button class="link" onClick=${() => setF('fim')}>Encerrar</button></header>
    <section class="palco-serie">${total > 0 && html`<div class="series-barra" role="img" aria-label=${`${prontas} de ${total} séries feitas`}>${a.itens.map((i, k) => html`<span key=${k} style=${`flex:${i.sets.length}`}>${i.sets.map((x) => html`<i class=${(x.ok ? 'ok' : '') + (x === vez?.s ? ' vez' : '') + (x.t === 'A' || x.t === 'D' ? ' leve' : '')} />`)}</span>`)}</div>`}
      ${vez ? html`<${DaVez} ...${vez} sug=${sugere(vez.i, histEx(vez.i.ex), a.leve)} grava=${grava} marcar=${marcar} ver=${() => setF({ ver: vez.i })} />` : html`<div class="tudo-feito"><h2>${total ? 'Tudo feito' : 'Qual é o primeiro exercício?'}</h2><p>${total ? 'Encerre para salvar, ou siga com mais um exercício.' : 'Escolha um para começar a marcar as séries.'}</p>${total > 0 ? html`<button class="bt" onClick=${() => setF('fim')}>Salvar o treino</button>` : html`<button class="bt" onClick=${() => setF('add')}>Adicionar exercício</button>`}</div>`}</section>
    <div class="miolo">${blocos}${total > 0 && html`<button class="bt fraco" onClick=${() => setF('add')}>Adicionar exercício</button>`}</div>
    ${falta != null && falta > -20 ? html`<div class=${'descanso' + (falta <= 0 ? ' acabou' : '')} role="timer"><i><u style=${`width:${Math.max(0, Math.min(100, (falta / (a.durDesc || 90)) * 100))}%`} /></i><div><b>${falta > 0 ? relogio(falta) : 'Vai'}</b><span>${falta > 0 ? 'Descanso' : 'Descanso acabou'}</span>${falta > 0 && html`<button aria-label="Tirar 15 segundos" onClick=${() => { a.fimDesc -= 15000; grava(); }}>-15</button><button aria-label="Somar 15 segundos" onClick=${() => { a.fimDesc += 15000; grava(); }}>+15</button>`}<button onClick=${() => { a.fimDesc = null; grava(); }}>${falta > 0 ? 'Pular' : 'Fechar'}</button></div></div>`
      : a.agora && html`<div class="descanso"><div><span style="color:#fff;font-size:16px;font-weight:600;padding:8px 0">${a.agora}</span><button onClick=${() => { a.agora = null; grava(); }}>Fechar</button></div></div>`}
    ${f === 'add' && html`<${Escolher} fechar=${() => setF(null)} ok=${(e) => { a.itens.push(montar({ ex: e.id, ...PADRAO }, a.leve)); grava(); }} />`}
    ${f?.anilha && html`<${Anilhas} kg=${f.anilha} fechar=${() => setF(null)} />`}
    ${f?.set && html`<${Folha} titulo="Tipo da série" fechar=${() => setF(null)}><${Opcoes} coluna rotulo="" valor=${f.set.t || ''} mudar=${(t) => { if (t) f.set.t = t; else delete f.set.t; grava(); setF(null); }} ops=${[['', 'Normal', 'Conta para volume e progressão'], ['A', 'Aquecimento', 'Não entra no volume nem nos recordes'], ['D', 'Drop-set', 'Continua a série anterior com menos carga, sem descanso'], ['F', 'Até a falha', 'Conta como série normal']]} />${f.i.sets.length > 1 && html`<button class="link perigo" onClick=${() => { f.i.sets = f.i.sets.filter((x) => x !== f.set); grava(); setF(null); }}>Tirar esta série</button>`}<//>`}
    ${f?.ver && html`<${Folha} titulo=${ex(f.ver.ex).nome} fechar=${() => setF(null)}><${Demo} e=${ex(f.ver.ex)} grande /><p class="nota">${sub(ex(f.ver.ex))}</p>${histEx(f.ver.ex).length > 0 && html`<h3>Últimas vezes</h3><table><tbody>${histEx(f.ver.ex).slice(-6).reverse().map((x) => html`<tr><td>${dataCurta(x.data)}</td><td>${x.sets.map((s) => (s.kg ? `${n1(s.kg)}x${s.reps}` : s.reps)).join(', ')}</td></tr>`)}</tbody></table>`}<button class="link perigo" onClick=${() => { const k = a.itens.indexOf(f.ver); if (k > 0 && !f.ver.bi) delete a.itens[k - 1].bi; a.itens.splice(k, 1); grava(); setF(null); }}>Tirar deste treino</button><//>`}
    ${f === 'fim' && html`<${Folha} titulo="Encerrar treino" fechar=${() => setF(null)} rodape=${html`<button class="bt" onClick=${terminar}>${prontas ? 'Salvar treino' : 'Descartar treino'}</button>`}><p>${prontas ? `${nSeries(prontas)} ${prontas === 1 ? 'marcada' : 'marcadas'}. ${prontas < total ? `${total - prontas === 1 ? 'Falta 1 série' : `Faltam ${total - prontas} séries`}, que não entra${total - prontas === 1 ? '' : 'm'} no histórico.` : 'Ficha completa.'}` : 'Você não marcou nenhuma série.'}</p>${prontas > 0 && html`<button class="link perigo" onClick=${() => setF('desc')}>Descartar este treino</button>`}<//>`}
    ${f === 'desc' && html`<${Confirma} titulo="Descartar este treino?" texto="As séries marcadas agora não serão salvas." acao="Descartar" fechar=${() => setF(null)} fazer=${() => { S.ativo = null; salvar('ativo'); sair(); }} />`}</main>`;
}
/** Palco da série atual: carga e repetições grandes, com botões de mais e menos ao alcance do polegar. */
function DaVez({ i, s, sug, grava, marcar, ver }) {
  const e = ex(i.ex), q = i.sets.indexOf(s), pd = padrao(i, q, sug), kg = s.kg ?? pd.kg, reps = s.reps ?? pd.reps, passo = i.inc || 2.5, normais = i.sets.filter((x) => x.t !== 'A' && x.t !== 'D');
  const qual = s.t === 'A' ? 'Aquecimento' : s.t === 'D' ? 'Drop-set, sem descanso' : `Série ${normais.indexOf(s) + 1} de ${normais.length}${s.t === 'F' ? ', até a falha' : ''}`, h = histEx(i.ex), ant = s.t === 'A' || s.t === 'D' ? null : h[h.length - 1]?.sets.filter((x) => x.t !== 'D')[normais.indexOf(s)];
  const poe = (k, v) => { s[k] = v == null ? null : Math.max(0, k === 'kg' ? Math.round(v * 100) / 100 : Math.round(v)); grava(); };
  const campo = (k, v, p, un, nome) => html`<div class="passo"><button aria-label=${`Menos ${nome}`} disabled=${!v} onClick=${() => poe(k, v - p)}><${Ic} n="menos" t="24" /></button><label><input inputmode="decimal" aria-label=${`${nome} da série da vez`} value=${v == null ? '' : String(v).replace('.', ',')} placeholder="0" onFocus=${(x) => x.target.select()} onChange=${(x) => poe(k, lerNum(x.target.value))} /><span>${un}</span></label><button aria-label=${`Mais ${nome}`} onClick=${() => poe(k, (v || 0) + p)}><${Ic} n="mais" t="24" /></button></div>`;
  return html`<div class="vez-topo"><div><p>${qual}</p><h2>${e.nome}</h2></div><button class="nu" aria-label=${`Ver como faz ${e.nome}`} onClick=${ver}><${Demo} e=${e} /></button></div>
    <div class="passos-serie">${campo('kg', kg, passo, 'kg', 'carga')}${campo('reps', reps, 1, 'reps', 'repetições')}</div>
    <p class="vez-dica">${ant ? `Da última vez: ${nomeSet({ ...ant, t: '' })}` : sug?.texto || `Faixa de ${i.min} a ${i.max} repetições`}</p>
    <button class="bt feita" onClick=${() => marcar(i, s, sug)}><${Ic} n="ok" t="22" />Série feita</button>`;
}
function Serie({ q, rot, ord, s, ant, sug, i, nome, tipo, marcar, grava }) {
  const pd = padrao(i, q, sug), T = { A: 'aquecimento', D: 'drop-set', F: 'até a falha' };
  const c = (k, r) => html`<input inputmode="decimal" aria-label=${`${r}, série ${ord} de ${nome}`} value=${s[k] == null ? '' : String(s[k]).replace('.', ',')} placeholder=${k === 'kg' ? (pd.kg == null ? '' : n1(pd.kg)) : k === 'reps' ? pd.reps : ''} onFocus=${(e) => e.target.select()} onChange=${(e) => { const v = lerNum(e.target.value); s[k] = v == null ? null : k === 'kg' ? v : Math.round(v); grava(); }} />`;
  return html`<div class=${s.ok ? 'ok' : ''}><button class=${'tipo ' + (s.t || '')} aria-label=${`Tipo da série ${ord}: ${T[s.t] || 'normal'}`} onClick=${tipo}>${rot}</button><span class="ant">${ant ? (ant.kg ? `${n1(ant.kg)} x ${ant.reps}` : ant.reps) : ''}</span>${c('kg', 'Carga')}${c('reps', 'Repetições')}${s.t === 'A' ? html`<span />` : c('rir', 'Repetições que sobraram')}<button class="check" aria-pressed=${s.ok} aria-label=${`Série ${ord} de ${nome} feita`} onClick=${marcar}><i><${Ic} n="ok" t="18" /></i></button></div>`;
}
function Anilhas({ kg, fechar }) {
  const [t, setT] = useState(kg), [b, setB] = useState(S.perfil.barra || 20), r = C.anilhas(t || 0, b || 0), COR = { 25: 'vermelha', 20: 'azul', 15: 'amarela', 10: 'verde', 5: 'branca', 2.5: 'preta', 1.25: 'aco2' };
  let x = 57;
  return html`<${Folha} titulo="Anilhas de cada lado" fechar=${fechar}><div class="dupla"><${Num} rotulo="Total" un="kg" valor=${t} mudar=${setT} /><${Num} rotulo="Barra" un="kg" valor=${b} mudar=${(v) => { setB(v); if (v) { S.perfil.barra = v; salvar('base'); } }} /></div>
    <svg class="barra-svg" viewBox="0 0 340 130" role="img" aria-label=${`De cada lado: ${r.lado.map(n1).join(', ')}`}><rect class="aco" x="0" y="61" width="340" height="8" rx="2" /><rect class="aco" x="46" y="47" width="10" height="36" rx="2" />${r.lado.map((p, k) => { const w = 22 + p * 0.35, h = 50 + Math.min(p, 20) * 3.6, xi = x; x += w + 1; return html`<g key=${k} class=${'anilha ' + COR[p]}><rect x=${xi} y=${65 - h / 2} width=${w} height=${h} rx="4" /><text x=${xi + w / 2} y="69">${String(p).replace('.', ',')}</text></g>`; })}</svg>
    <p class="conta">${r.abaixo ? 'O total é menor que a barra.' : r.lado.length ? html`<b>${r.lado.map((p) => n1(p)).join(' + ')}</b> de cada lado${r.sobra ? `. Faltam ${n1(r.sobra)} kg no total, que não fecham com anilha comum` : ''}` : 'Só a barra.'}</p><//>`;
}
