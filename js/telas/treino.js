import { html, useState, useEffect, useRef, Folha, Num, Texto, Confirma, Ic, Demo, aviso, mil, n1, dataCurta, relogio, lerNum, Vazio } from '../ui.js';
import * as C from '../calc.js';
import { S, hoje, salvar, salvarTreino, apagarTreino, id } from '../store.js';
import { buscarEx, ex, histEx } from '../dados.js';
import { NOMES } from '../insights.js';

const PADRAO = { series: 3, min: 8, max: 12, desc: 90, inc: 2.5, obs: '' };
const EQ = { barra: 'barra', halteres: 'halteres', polia: 'polia', maquina: 'máquina', corpo: 'peso do corpo', outro: '' };
const sub = (e) => [NOMES[e.musculo] || e.musculo, EQ[e.eq]].filter(Boolean).join(', ');

export function novoTreino(r) {
  S.ativo = { id: id(), rotina: r?.id || null, nome: r?.nome || 'Treino livre', data: hoje(), inicio: Date.now(), itens: (r?.itens || []).map(montar) };
  salvar('ativo');
}
const montar = (i) => ({ ...i, sets: Array.from({ length: i.series }, () => ({ kg: null, reps: null, rir: null, ok: false })) });

// ---------- Lista de fichas ----------

export function Treino({ ir, iniciar }) {
  const [ed, setEd] = useState(null), [ver, setVer] = useState(null), ult = [...S.treinos].reverse().slice(0, 12);
  const sem = S.treinos.filter((t) => t.data >= C.inicioSemana(hoje()));
  return html`<main><header class="cab"><h1>Treino</h1><p>${sem.length ? `${sem.length} ${sem.length === 1 ? 'treino' : 'treinos'} nesta semana, ${mil(sem.reduce((s, t) => s + C.volumeTreino(t), 0))} kg levantados` : 'Nenhum treino nesta semana ainda'}</p></header><div class="miolo">
    ${S.ativo && html`<section class="chamada"><div><h2>${S.ativo.nome}</h2><p>Em andamento</p></div><button class="bt" onClick=${() => ir('sessao')}>Continuar</button></section>`}
    ${!S.rotinas.length && html`<${Vazio} titulo="Monte sua primeira ficha" texto="Escolha os exercícios, as séries e a faixa de repetições. O app sugere a carga a partir do seu último treino." />`}
    ${S.rotinas.map((r) => { const u = [...S.treinos].reverse().find((t) => t.rotina === r.id); return html`<section class="ficha" key=${r.id}><header><div><h2>${r.nome}</h2><p>${u ? `Última vez em ${dataCurta(u.data)}` : 'Ainda não treinou esta'}</p></div><button class="redondo" aria-label=${`Editar ${r.nome}`} onClick=${() => setEd(r)}><${Ic} n="editar" t="20" /></button></header>
      <ul>${r.itens.map((i, k) => html`<li key=${k}><span>${ex(i.ex).nome}</span><b>${i.series} x ${i.min === i.max ? i.min : `${i.min} a ${i.max}`}</b></li>`)}</ul>${!S.ativo && html`<button class="bt" disabled=${!r.itens.length} onClick=${() => iniciar(r)}>Treinar</button>`}</section>`; })}
    <div class="acoes"><button class=${'bt' + (S.rotinas.length ? ' fraco' : '')} onClick=${() => setEd({ nome: '', itens: [] })}>Nova ficha</button><button class="bt fraco" onClick=${() => ir('coach')}>Montar com IA</button></div>
    ${!S.ativo && html`<button class="link" onClick=${() => iniciar(null)}>Treino livre, sem ficha</button>`}
    ${ult.length > 0 && html`<section><h2>Últimos treinos</h2>${ult.map((t) => html`<button class="item" key=${t.id} onClick=${() => setVer(t)}><span>${t.nome}<small>${dataCurta(t.data)}, ${Math.max(1, Math.round((t.fim - t.inicio) / 60000))} min</small></span><b>${mil(C.volumeTreino(t))} kg</b></button>`)}</section>`}</div>
    ${ed && html`<${Editor} r=${ed} fechar=${() => setEd(null)} />`}
    ${ver && html`<${Folha} titulo=${`${ver.nome}, ${dataCurta(ver.data)}`} fechar=${() => setVer(null)}>${ver.itens.filter((i) => C.feitas(i).length).map((i) => html`<section class="bloco"><h3>${ex(i.ex).nome}</h3><p>${C.feitas(i).map((s) => `${s.kg ? `${n1(s.kg)} kg x ` : ''}${s.reps}`).join('  /  ')}</p></section>`)}
      <button class="link perigo" onClick=${() => { apagarTreino(ver); setVer(null); aviso('Treino apagado', () => salvarTreino(ver)); }}>Apagar este treino</button><//>`}</main>`;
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
    ${itens.map((i, k) => { const e = ex(i.ex); return html`<div class="montar" key=${i.ex + k}><${Demo} e=${e} /><button class="nu" onClick=${() => setAj(k)}><span>${e.nome}<small>${i.series} x ${i.min} a ${i.max}, descanso ${relogio(i.desc)}</small></span></button>
      <span class="ordem"><button aria-label=${`Subir ${e.nome}`} disabled=${!k} onClick=${() => move(k, -1)}><${Ic} n="cima" t="18" /></button><button aria-label=${`Descer ${e.nome}`} disabled=${k === itens.length - 1} onClick=${() => move(k, 1)}><${Ic} n="baixo" t="18" /></button></span></div>`; })}
    <button class="bt fraco" onClick=${() => setEsc(true)}>Adicionar exercício</button>
    ${r.id && html`<button class="link perigo" onClick=${() => setAp(true)}>Apagar ficha</button>`}
    ${esc && html`<${Escolher} ja=${itens.map((i) => i.ex)} fechar=${() => setEsc(false)} ok=${(e) => { setItens([...itens, { ex: e.id, ...PADRAO, ...(e.eq === 'corpo' ? { inc: 2.5 } : {}) }]); aviso(`${e.nome} na ficha`); }} varios />`}
    ${aj != null && html`<${Ajuste} i=${itens[aj]} fechar=${() => setAj(null)} ok=${(v) => { setItens(itens.map((x, k) => (k === aj ? v : x))); setAj(null); }} tirar=${() => { setItens(itens.filter((_, k) => k !== aj)); setAj(null); }} />`}
    ${ap && html`<${Confirma} titulo="Apagar esta ficha?" texto="Os treinos que você já fez com ela continuam no histórico." acao="Apagar ficha" fechar=${() => setAp(false)} fazer=${() => { S.rotinas = S.rotinas.filter((x) => x.id !== r.id); salvar('base'); fechar(); }} />`}<//>`;
}
function Ajuste({ i, ok, tirar, fechar }) {
  const [v, setV] = useState({ ...i }), m = (k) => (x) => setV({ ...v, [k]: x }), bom = v.series >= 1 && v.series <= 12 && v.min >= 1 && v.max >= v.min && v.desc != null, int = (x) => Math.round(x);
  return html`<${Folha} titulo=${ex(i.ex).nome} fechar=${fechar} rodape=${html`<button class="bt" disabled=${!bom} onClick=${() => ok({ ...v, series: int(v.series), min: int(v.min), max: int(v.max), inc: v.inc || 2.5 })}>Pronto</button>`}>
    <${Demo} e=${ex(i.ex)} grande /><div class="tripla"><${Num} rotulo="Séries" valor=${v.series} mudar=${m('series')} /><${Num} rotulo="Rep. mín." valor=${v.min} mudar=${m('min')} /><${Num} rotulo="Rep. máx." valor=${v.max} mudar=${m('max')} /></div>
    <div class="dupla"><${Num} rotulo="Descanso" un="s" valor=${v.desc} mudar=${m('desc')} /><${Num} rotulo="Subir de quanto" un="kg" valor=${v.inc} mudar=${m('inc')} /></div>
    <${Texto} rotulo="Observação" ph="Banco no furo 4" valor=${v.obs} mudar=${m('obs')} /><button class="link perigo" onClick=${tirar}>Tirar da ficha</button><//>`;
}
function Escolher({ ok, fechar, varios, ja = [] }) {
  const [b, setB] = useState(''), [m, setM] = useState(''), [novo, setNovo] = useState(false), [add, setAdd] = useState(ja), res = buscarEx(b, m || undefined).slice(0, 60);
  const usar = (e) => { ok(e); if (varios) setAdd([...add, e.id]); else fechar(); };
  return html`<${Folha} titulo="Escolher exercício" fechar=${fechar} rodape=${varios && html`<button class="bt" onClick=${fechar}>Concluir</button>`}>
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
/** Valores que entram se a série for marcada em branco: a série anterior de hoje, depois a sugestão. */
function padrao(i, n, sug) {
  const ant = i.sets.slice(0, n).reverse().find((s) => s.ok);
  return { kg: ant?.kg ?? sug?.kg ?? (ex(i.ex).eq === 'corpo' ? 0 : null), reps: sug?.reps ?? ant?.reps ?? i.min };
}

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
  const grava = () => salvar('ativo'), falta = a.fimDesc ? Math.ceil((a.fimDesc - Date.now()) / 1000) : null, feitas = a.itens.reduce((s, i) => s + C.feitas(i).length, 0);
  const marcar = (i, s, sug) => {
    audio ||= window.AudioContext && new AudioContext();
    if (s.ok) { s.ok = false; return grava(); }
    const pd = padrao(i, i.sets.indexOf(s), sug);
    if ((s.kg ?? pd.kg) == null) return aviso('Digite a carga desta série. Sem peso, ponha 0.');
    s.kg = s.kg ?? pd.kg; s.reps = s.reps ?? pd.reps; s.ok = true;
    a.fimDesc = i.desc ? Date.now() + i.desc * 1000 : null;
    const h = histEx(i.ex), antes = Math.max(0, ...h.map((x) => x.melhor.v), ...C.feitas(i).filter((x) => x !== s).map((x) => C.melhorSet([x]).v));
    if (h.length && C.melhorSet([s]).v > antes + 1e-6) aviso(`Recorde em ${ex(i.ex).nome}: ${s.kg ? `${n1(s.kg)} kg x ` : ''}${s.reps}`);
    grava();
  };
  const terminar = () => { const t = { id: a.id, rotina: a.rotina, nome: a.nome, data: a.data, inicio: a.inicio, fim: Date.now(), itens: a.itens.map(({ ex: e, sets }) => ({ ex: e, sets: sets.filter((s) => s.ok && s.reps > 0) })).filter((i) => i.sets.length) }; const vol = C.volumeTreino(t); if (t.itens.length) salvarTreino(t); S.ativo = null; salvar('ativo'); sair(); aviso(t.itens.length ? `Treino salvo: ${nSeries(feitas)}, ${mil(vol)} kg` : 'Treino descartado'); };
  return html`<main class="sessao"><header class="cab fixo"><button class="redondo" aria-label="Voltar sem encerrar" onClick=${sair}><${Ic} n="baixo" /></button><div><h1>${a.nome}</h1><p>${relogio((Date.now() - a.inicio) / 1000)}, ${nSeries(feitas)} ${feitas === 1 ? 'feita' : 'feitas'}</p></div><button class="bt peq" onClick=${() => setF('fim')}>Encerrar</button></header>
    <div class="miolo">${a.itens.map((i, k) => { const e = ex(i.ex), h = histEx(i.ex), u = h[h.length - 1], sug = C.sugestao(i, h); return html`<section class="exec" key=${i.ex + k}>
      <header><button class="nu" aria-label=${`Ver ${e.nome}`} onClick=${() => setF({ ver: i })}><${Demo} e=${e} /></button><div><h2>${e.nome}</h2><p>${i.series} x ${i.min} a ${i.max}${u ? `. Última: ${u.sets.map((s) => (s.kg ? `${n1(s.kg)}x${s.reps}` : s.reps)).join(', ')}` : ''}</p></div></header>
      ${sug && html`<p class=${'sug' + (sug.sobe ? ' sobe' : '')}>${sug.texto}</p>`}${i.obs && html`<p class="nota">${i.obs}</p>`}
      <div class="grade-sets"><span>Série</span><span>kg</span><span>Rep.</span><span>RIR</span><span />${i.sets.map((s, n) => html`<${Serie} key=${n} n=${n + 1} s=${s} sug=${sug} i=${i} nome=${e.nome} marcar=${() => marcar(i, s, sug)} grava=${grava} />`)}</div>
      <div class="acoes finas"><button class="link" onClick=${() => { i.sets.push({ kg: null, reps: null, rir: null, ok: false }); grava(); }}>Mais uma série</button>${i.sets.length > 1 && html`<button class="link" onClick=${() => { i.sets.pop(); grava(); }}>Tirar última</button>`}${e.eq === 'barra' && html`<button class="link" onClick=${() => setF({ anilha: sug?.kg || u?.melhor.kg || 60 })}>Anilhas</button>`}</div></section>`; })}
      <button class="bt fraco" onClick=${() => setF('add')}>Adicionar exercício</button></div>
    ${falta != null && falta > -20 && html`<div class=${'descanso' + (falta <= 0 ? ' acabou' : '')} role="timer"><b>${falta > 0 ? relogio(falta) : 'Bora'}</b><span>${falta > 0 ? 'descanso' : 'descanso acabou'}</span>${falta > 0 && html`<button onClick=${() => { a.fimDesc += 15000; grava(); }}>+15 s</button>`}<button onClick=${() => { a.fimDesc = null; grava(); }}>${falta > 0 ? 'Pular' : 'Fechar'}</button></div>`}
    ${f === 'add' && html`<${Escolher} fechar=${() => setF(null)} ok=${(e) => { a.itens.push(montar({ ex: e.id, ...PADRAO })); grava(); }} />`}
    ${f?.anilha && html`<${Anilhas} kg=${f.anilha} fechar=${() => setF(null)} />`}
    ${f?.ver && html`<${Folha} titulo=${ex(f.ver.ex).nome} fechar=${() => setF(null)}><${Demo} e=${ex(f.ver.ex)} grande /><p>${sub(ex(f.ver.ex))}</p>${histEx(f.ver.ex).slice(-6).reverse().map((x) => html`<p class="hist"><b>${dataCurta(x.data)}</b> ${x.sets.map((s) => (s.kg ? `${n1(s.kg)} kg x ${s.reps}` : s.reps)).join(', ')}</p>`)}<button class="link perigo" onClick=${() => { a.itens = a.itens.filter((x) => x !== f.ver); grava(); setF(null); }}>Tirar deste treino</button><//>`}
    ${f === 'fim' && html`<${Folha} titulo="Encerrar treino" fechar=${() => setF(null)} rodape=${html`<button class="bt" onClick=${terminar}>${feitas ? 'Salvar treino' : 'Descartar treino'}</button>`}><p>${feitas ? `${nSeries(feitas)} ${feitas === 1 ? 'marcada' : 'marcadas'}. Séries sem marcar ficam de fora.` : 'Você não marcou nenhuma série.'}</p>${feitas > 0 && html`<button class="link perigo" onClick=${() => setF('desc')}>Descartar este treino</button>`}<//>`}
    ${f === 'desc' && html`<${Confirma} titulo="Descartar este treino?" texto="As séries marcadas agora não serão salvas." acao="Descartar" fechar=${() => setF(null)} fazer=${() => { S.ativo = null; salvar('ativo'); sair(); }} />`}</main>`;
}
function Serie({ n, s, sug, i, nome, marcar, grava }) {
  const pd = padrao(i, n - 1, sug);
  const c = (k, r) => html`<input inputmode="decimal" aria-label=${`${r}, série ${n} de ${nome}`} value=${s[k] == null ? '' : String(s[k]).replace('.', ',')} placeholder=${k === 'kg' ? (pd.kg == null ? '' : n1(pd.kg)) : k === 'reps' ? pd.reps : ''} onChange=${(e) => { const v = lerNum(e.target.value); s[k] = v == null ? null : k === 'kg' ? v : Math.round(v); grava(); }} />`;
  return html`<b class=${s.ok ? 'feito' : ''}>${n}</b>${c('kg', 'Carga')}${c('reps', 'Repetições')}${c('rir', 'Repetições que sobraram')}<button class="check" aria-pressed=${s.ok} aria-label=${`Série ${n} de ${nome} feita`} onClick=${marcar}><${Ic} n="ok" /></button>`;
}
function Anilhas({ kg, fechar }) {
  const [t, setT] = useState(kg), [b, setB] = useState(S.perfil.barra || 20), r = C.anilhas(t || 0, b || 0), COR = { 25: 'vermelha', 20: 'azul', 15: 'amarela', 10: 'verde', 5: 'branca', 2.5: 'preta', 1.25: 'aco2' };
  let x = 60;
  return html`<${Folha} titulo="Anilhas de cada lado" fechar=${fechar}><div class="dupla"><${Num} rotulo="Total" un="kg" valor=${t} mudar=${setT} /><${Num} rotulo="Barra" un="kg" valor=${b} mudar=${(v) => { setB(v); if (v) { S.perfil.barra = v; salvar('base'); } }} /></div>
    <svg class="barra solta" viewBox="0 0 340 124" role="img" aria-label=${r.lado.join(', ')}><rect class="aco" x="0" y="57" width="340" height="10" /><rect class="aco" x="46" y="44" width="12" height="36" rx="2" />${r.lado.map((p, k) => { const w = 14 + p * 0.5, h = 44 + Math.min(p, 20) * 3.4, xi = x; x += w + 2; return html`<g key=${k} class=${'anilha ' + COR[p]}><rect x=${xi} y=${62 - h / 2} width=${w} height=${h} rx="4" /></g>`; })}</svg>
    <p class="conta">${r.abaixo ? 'O total é menor que a barra.' : r.lado.length ? html`<b>${r.lado.map((p) => n1(p)).join(' + ')}</b> de cada lado${r.sobra ? `. Faltam ${n1(r.sobra)} kg no total, que não fecham com anilha comum` : ''}` : 'Só a barra.'}</p><//>`;
}
