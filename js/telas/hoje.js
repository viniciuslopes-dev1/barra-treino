import { html, useState, Topo, Folha, Num, Opcoes, Faisca, Ic, aviso, mil, n1, dataLonga } from '../ui.js';
import { Barra, Carga, COR_REF, letraFicha } from '../barra.js';
import * as C from '../calc.js';
import { S, hoje, salvar, mudaDia } from '../store.js';
import { mapaEx } from '../dados.js';
import { insights } from '../insights.js';
import { REFS } from '../coach.js';
import { pontosDoDia, foguinho, chama, ATIVO } from '../pontos.js';
import { Foguinho } from '../foguinho.js';
import { C as Conta } from '../conta.js';
import { FolhaLeve } from './treino.js';

const LETRA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const ICONE = { aviso: 'alerta', ok: 'ok', info: 'info' };

/** A semana carregada na barra: altura é ponto, vermelho é dia de treino. */
function Semana({ h, ir }) {
  const ini = C.inicioSemana(h);
  return html`<${Barra} rotulo="Pontos de cada dia da semana" itens=${Array.from({ length: 7 }, (_, i) => { const d = C.somaDias(ini, i), p = d > h ? { total: 0 } : pontosDoDia(S, d); return { v: p.total / 100, tipo: p.treinou ? 'tr' : '', hj: d === h, fut: d > h, rot: html`${LETRA[i]}<b>${C.deIso(d).getDate()}</b>`, aria: `${dataLonga(d)}: ${p.total} pontos${p.treinou ? ', treinou' : ''}`, toque: () => ir('dieta', { data: d }) }; })} />`;
}
const porRef = (itens = []) => REFS.map((r) => ({ nome: r, cor: COR_REF[r], v: C.somaItens(itens.filter((i) => i.ref === r)).kcal }));
/** Placar do dia: o que resta em número grande e as refeições carregadas na barra. */
export function Calorias({ t, m, itens, macros, children }) {
  const resta = Math.round(m.kcal - t.kcal);
  return html`<section class="kcal"><p class=${'placar' + (resta < 0 ? ' passou' : '')}><b>${mil(Math.abs(resta))}</b><span>kcal<br />${resta >= 0 ? 'restantes' : 'acima da meta'}</span></p>
    ${t.kcal > 0 ? html`<${Carga} partes=${porRef(itens)} meta=${m.kcal} rotulo=${`${mil(t.kcal)} de ${mil(m.kcal)} kcal`} /><p class="de-ate"><span>${mil(t.kcal)} kcal comidas</span><span>meta ${mil(m.kcal)}</span></p>` : html`<p class="sem-comida">Nenhuma refeição lançada. Cada uma entra aqui como uma anilha na barra.</p>`}
    ${macros && html`<dl class="macros">${[['Proteína', t.p, m.prot], ['Carbo', t.c, m.carb], ['Gordura', t.g, m.gord]].map(([n, v, x]) => html`<div key=${n}><dt>${n}</dt><dd>${mil(v)}<small> / ${mil(x)} g</small></dd><i><u style=${`width:${Math.min(100, (v / x) * 100 || 0)}%`} /></i></div>`)}</dl>`}${children}</section>`;
}
function Proximo({ ir, iniciar, h }) {
  const a = S.ativo, feito = S.treinos.filter((x) => x.data === h).pop(), rot = C.proximaRotina(S.rotinas, S.treinos), leve = C.emLeve(S.descarga, h), alvo = a || (feito ? null : rot);
  if (!a && !feito && !rot) return html`<section class="painel"><h2>Monte sua primeira ficha</h2><p>Escolha os exercícios ou peça para a IA montar com você.</p><div class="acoes"><button class="bt" onClick=${() => ir('treino', { nova: 1 })}>Montar ficha</button><button class="bt fraco" onClick=${() => ir('coach', { texto: 'Monte uma ficha para mim' })}>Com IA</button></div></section>`;
  if (!alvo) return html`<button class="painel pronto nu" onClick=${() => ir('treino')}><span class="selo"><${Ic} n="ok" t="18" f />Treino feito</span><h2>${letraFicha(feito.nome)[1]}</h2><b class="peso-total">${mil(C.volumeTreino(feito))}<small> kg em ${feito.itens.reduce((s, i) => s + C.contaSeries(i), 0)} séries</small></b></button>`;
  const feitas = a ? a.itens.reduce((s, i) => s + i.sets.filter((x) => x.ok).length, 0) : 0;
  const [l, n] = letraFicha(alvo.nome, S.rotinas.findIndex((r) => r.id === (a ? a.rotina : alvo.id)));
  return html`<section class=${'painel' + (l ? ' com-letra' : '')}>${l && html`<span class="letrona" aria-hidden="true">${l}</span>`}<div><p>${a ? 'Treino em andamento' : 'Próximo treino'}</p><h2>${n}</h2><p>${a ? feitas ? `${feitas} ${feitas === 1 ? 'série feita' : 'séries feitas'}` : 'Nenhuma série feita ainda' : `${alvo.itens.length} exercícios, uns ${C.duracao(alvo)} min${leve ? ', semana leve' : ''}`}</p></div><button class="bt" onClick=${() => (a ? ir('sessao') : iniciar(rot))}>${a ? 'Continuar treino' : 'Começar treino'}</button></section>`;
}
export function Hoje({ ir, abrirPerfil, iniciar }) {
  const h = hoje(), d = S.diario[h] || {}, t = C.somaItens(d.itens), m = S.metas, [folha, setFolha] = useState(null), [todos, setTodos] = useState(false);
  const lista = insights(S, mapaEx(), h), fg = foguinho(S, h), pts = pontosDoDia(S, h).total, tend = C.tendencia(S.pesos).slice(-30), copos = Math.min(10, Math.round(m.agua / 250)), cheios = Math.round(((d.agua || 0) / m.agua) * copos);
  const agua = (v) => mudaDia(h, (x) => { x.agua = Math.max(0, (x.agua || 0) + v); }), fecha = () => setFolha(null);
  return html`<main><${Topo} titulo="Hoje" sub=${dataLonga(h)} ir=${ir} abrirPerfil=${abrirPerfil} baixo=${html`<${Semana} h=${h} ir=${ir} />`} />
    <button class="faixa" onClick=${() => ir('duelo')}><${Foguinho} cor=${Conta.perfil?.cor || 0} forca=${chama(fg.n)} t="70" adesivo /><span><b>${fg.n}</b>${fg.n === 1 ? 'dia seguido' : 'dias seguidos'}</span><span class="hoje-pts"><b>${pts}</b>${fg.hojeOk ? 'pontos hoje' : html`de ${ATIVO} pontos<br />para ${fg.n ? 'manter' : 'acender'}`}</span></button>
    <${Proximo} ir=${ir} iniciar=${iniciar} h=${h} />
    <div class="miolo">
      <${Calorias} t=${t} m=${m} itens=${d.itens}><p class="prot"><span>Proteína</span><b>${mil(t.p)}<small> de ${mil(m.prot)} g</small></b><i><u style=${`width:${Math.min(100, (t.p / m.prot) * 100 || 0)}%`} /></i></p><div class="atalhos">${porRef(d.itens).slice(0, 4).map((r) => html`<button key=${r.nome} class=${'toque ' + r.cor + (r.v ? '' : ' falta')} aria-label=${`Adicionar em ${r.nome}`} onClick=${() => ir('dieta', { add: r.nome })}><i />${r.nome}<b>${r.v ? mil(r.v) : html`<${Ic} n="mais" t="20" />`}</b></button>`)}</div><//>
      <section class="corpo-dia" aria-label="Corpo hoje">
        <button onClick=${() => setFolha('peso')}><span>Peso</span>${S.pesos[h] ? html`<b>${n1(S.pesos[h])}<small> kg</small></b>` : html`<b class="vz">Anotar</b>`}<${Faisca} v=${tend.map((x) => x.t)} /></button>
        <div><span>Água</span><b>${n1((d.agua || 0) / 1000)}<small> de ${n1(m.agua / 1000)} L</small></b><div class="mm"><button aria-label="Tirar 250 ml" disabled=${!d.agua} onClick=${() => agua(-250)}><${Ic} n="menos" t="20" /></button><div class="gotas">${Array.from({ length: copos }, (_, i) => html`<i class=${i < cheios ? 'on' : ''} />`)}</div><button aria-label="Somar 250 ml" onClick=${() => agua(250)}><${Ic} n="mais" t="20" /></button></div></div>
        <button onClick=${() => setFolha('mov')}><span>Passos e cardio</span>${d.passos ? html`<b>${mil(d.passos)}</b>` : html`<b class="vz">Anotar</b>`}<small>${d.cardio ? `${d.cardio} min de cardio` : ''}</small></button>
        <button onClick=${() => setFolha('como')}><span>Sono e fome</span>${d.sono ? html`<b>${n1(d.sono)}<small> h</small></b>` : html`<b class="vz">Anotar</b>`}<small>${[d.fome && `fome ${d.fome}`, d.energia && `energia ${d.energia}`].filter(Boolean).join(', ')}</small></button></section>
      ${lista.length > 0 && html`<section class="cx"><h2>O que seus dados dizem</h2>${(todos ? lista : lista.slice(0, 2)).map((i) => html`<article key=${i.titulo} class=${'insight ' + i.tipo}><${Ic} n=${ICONE[i.tipo]} t="21" f /><h3>${i.titulo}</h3><p>${i.texto}</p>${i.acao === 'leve' && html`<button onClick=${() => setFolha('leve')}>Programar semana leve</button>`}</article>`)}${lista.length > 2 && !todos && html`<button class="link" onClick=${() => setTodos(true)}>Ver mais ${lista.length - 2}</button>`}</section>`}
    </div>
    ${folha === 'peso' && html`<${FolhaPeso} fechar=${fecha} />`}${folha === 'mov' && html`<${FolhaMov} fechar=${fecha} />`}${folha === 'como' && html`<${FolhaComo} fechar=${fecha} />`}${folha === 'leve' && html`<${FolhaLeve} fechar=${fecha} />`}</main>`;
}
export function FolhaPeso({ fechar }) {
  const [data, setData] = useState(hoje()), [v, setV] = useState(S.pesos[hoje()] ?? null), ult = C.ultimoPeso(S.pesos), ok = v >= 35 && v <= 350;
  return html`<${Folha} titulo="Peso" fechar=${fechar} rodape=${html`<button class="bt" disabled=${!ok} onClick=${() => { S.pesos = { ...S.pesos, [data]: v }; salvar('base'); aviso('Peso salvo'); fechar(); }}>Salvar peso</button>`}>
    <${Num} id="peso-dia" auto rotulo="Peso" un="kg" ph=${ult ? n1(ult) : ''} valor=${v} mudar=${setV} />
    <label class="campo"><span>Dia</span><span class="caixa"><input type="date" max=${hoje()} value=${data} onChange=${(e) => { if (e.target.value && e.target.value <= hoje()) { setData(e.target.value); setV(S.pesos[e.target.value] ?? null); } }} /></span></label>
    <p class="nota">Pese ao acordar, depois do banheiro e antes de comer. Oscilar 1 kg de um dia para o outro é normal: olhe a tendência em Evolução.</p>
    ${S.pesos[data] && Object.keys(S.pesos).length > 1 && html`<button class="link perigo" onClick=${() => { const { [data]: _, ...r } = S.pesos; S.pesos = r; salvar('base'); fechar(); }}>Apagar esta pesagem</button>`}<//>`;
}
function FolhaMov({ fechar }) {
  const h = hoje(), d = S.diario[h] || {}, [p, setP] = useState(d.passos), [c, setC] = useState(d.cardio);
  return html`<${Folha} titulo="Passos e cardio" fechar=${fechar} rodape=${html`<button class="bt" onClick=${() => { mudaDia(h, (x) => { x.passos = p || null; x.cardio = c || null; }); fechar(); }}>Salvar</button>`}>
    <${Num} rotulo="Passos de hoje" valor=${p} mudar=${setP} /><${Num} rotulo="Cardio" un="min" valor=${c} mudar=${setC} />
    <p class="nota">Os passos estão no app Saúde do iPhone. Um app web não consegue ler de lá. As calorias do cardio não somam na sua meta: elas já entram no gasto medido pelo peso.</p><//>`;
}
function FolhaComo({ fechar }) {
  const h = hoje(), d = S.diario[h] || {}, [s, setS] = useState(d.sono), [f, setF] = useState(d.fome), [e, setE] = useState(d.energia), n = [1, 2, 3, 4, 5].map((x) => [x, String(x)]);
  return html`<${Folha} titulo="Sono, fome e energia" fechar=${fechar} rodape=${html`<button class="bt" onClick=${() => { mudaDia(h, (x) => { x.sono = s && s <= 24 ? s : null; x.fome = f || null; x.energia = e || null; }); fechar(); }}>Salvar</button>`}>
    <${Num} rotulo="Dormi" un="horas" valor=${s} mudar=${setS} /><${Opcoes} rotulo="Fome no dia, de 1 (nenhuma) a 5 (muita)" valor=${f} mudar=${setF} ops=${n} /><${Opcoes} rotulo="Energia, de 1 (acabado) a 5 (ótima)" valor=${e} mudar=${setE} ops=${n} /><//>`;
}
