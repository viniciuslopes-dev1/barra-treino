import { html, useState, Topo, Folha, Num, Opcoes, Macros, Anel, Faisca, Comida, Demo, Ic, aviso, mil, n1, dataLonga } from '../ui.js';
import * as C from '../calc.js';
import { S, hoje, salvar, mudaDia } from '../store.js';
import { mapaEx, ex } from '../dados.js';
import { insights } from '../insights.js';
import { REFS } from '../coach.js';
import { pontosDoDia, foguinho, chama, ATIVO } from '../pontos.js';
import { Foguinho } from '../foguinho.js';
import { C as Conta } from '../conta.js';
import { FolhaLeve } from './treino.js';

const LETRA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'], FIG = { 'Café': 'café', 'Almoço': 'arroz com feijão', 'Lanche': 'maçã', 'Jantar': 'macarrão', 'Ceia': 'chá,' };
const ICONE = { aviso: 'alerta', ok: 'ok', info: 'info' };

function Semana({ h, ir, fg }) {
  const ini = C.inicioSemana(h), dias = Array.from({ length: 7 }, (_, i) => C.somaDias(ini, i)), tr = new Set(S.treinos.map((t) => t.data));
  return html`<div class="semana">${dias.map((d, i) => { const k = C.somaItens(S.diario[d]?.itens).kcal / S.metas.kcal; return html`<button key=${d} class=${d === h ? 'hj' : ''} disabled=${d > h} aria-label=${`${dataLonga(d)}: ${mil(k * 100)}% das calorias${tr.has(d) ? ', treinou' : ''}`} onClick=${() => ir('dieta', { data: d })}>${LETRA[i]}<${Anel} k=${k}>${C.deIso(d).getDate()}<//><i>${fg.mapa[d] && html`<${Ic} n=${fg.mapa[d]} t="17" f />`}</i></button>`; })}</div>`;
}
export function Calorias({ t, m, children }) {
  const resta = Math.round(m.kcal - t.kcal);
  return html`<section class="cx kcal"><div class="kcal-topo"><p class="placar"><b>${mil(Math.abs(resta))}</b>kcal ${resta >= 0 ? 'restantes' : 'acima da meta'}</p><p class="conta-kcal"><span>Meta</span><b>${mil(m.kcal)}</b><span>Comida</span><b>${mil(t.kcal)}</b></p></div>
    <span class=${'trilho' + (resta < 0 ? ' passou' : '')} role="img" aria-label=${`${mil(t.kcal)} de ${mil(m.kcal)} kcal`}><u style=${`width:${Math.min(100, (t.kcal / m.kcal) * 100)}%`} /></span><${Macros} t=${t} m=${m} />${children}</section>`;
}
function Proximo({ ir, iniciar, h }) {
  const a = S.ativo, feito = S.treinos.filter((x) => x.data === h).pop(), rot = C.proximaRotina(S.rotinas, S.treinos), leve = C.emLeve(S.descarga, h), alvo = a || (feito ? null : rot);
  if (!a && !feito && !rot) return html`<section class="cx fundo-direto"><div><h2>Monte sua primeira ficha</h2><p class="nota">Escolha os exercícios ou peça para a IA montar com você.</p></div><div class="acoes"><button class="bt" onClick=${() => ir('treino', { nova: 1 })}>Montar ficha</button><button class="bt fraco" onClick=${() => ir('coach', { texto: 'Monte uma ficha para mim' })}>Com IA</button></div></section>`;
  if (!alvo) return html`<button class="cx nu toque" onClick=${() => ir('treino')}><span class="selo"><${Ic} n="ok" t="16" f />Treino feito</span><h2>${feito.nome}</h2><p class="nota">${feito.itens.reduce((s, i) => s + C.contaSeries(i), 0)} séries, ${mil(C.volumeTreino(feito))} kg levantados</p></button>`;
  const fotos = alvo.itens.map((i) => ex(i.ex)).filter((e) => !e.proprio).slice(0, 4);
  return html`<section class="cx prox">${fotos.length > 0 && html`<div class="fila">${fotos.map((e) => html`<${Demo} e=${e} />`)}</div>`}<div><div><h2>${alvo.nome}</h2><p>${a ? 'Treino em andamento' : `${alvo.itens.length} exercícios, uns ${C.duracao(alvo)} min${leve ? ', semana leve' : ''}`}</p></div><button class="bt" onClick=${() => (a ? ir('sessao') : iniciar(rot))}>${a ? 'Continuar treino' : 'Começar treino'}</button></div></section>`;
}
export function Hoje({ ir, abrirPerfil, iniciar }) {
  const h = hoje(), d = S.diario[h] || {}, t = C.somaItens(d.itens), m = S.metas, [folha, setFolha] = useState(null), [todos, setTodos] = useState(false);
  const lista = insights(S, mapaEx(), h), fg = foguinho(S, h), pts = pontosDoDia(S, h).total, tend = C.tendencia(S.pesos).slice(-30), copos = Math.min(10, Math.round(m.agua / 250)), cheios = Math.round(((d.agua || 0) / m.agua) * copos);
  const agua = (v) => mudaDia(h, (x) => { x.agua = Math.max(0, (x.agua || 0) + v); }), fecha = () => setFolha(null);
  return html`<main><${Topo} titulo="Hoje" sub=${dataLonga(h)} ir=${ir} abrirPerfil=${abrirPerfil} baixo=${html`<${Semana} h=${h} ir=${ir} fg=${fg} /><button class="faixa" onClick=${() => ir('duelo')}><${Foguinho} cor=${Conta.perfil?.cor || 0} forca=${chama(fg.n)} t="76" adesivo /><span><b>${fg.n}</b>${fg.n === 1 ? 'dia seguido' : 'dias seguidos'}</span><span class="hoje-pts"><b>${pts}</b>${fg.hojeOk ? 'pontos hoje' : `de ${ATIVO} para ${fg.n ? 'manter' : 'acender'}`}</span></button>`} />
    <div class="miolo">
      <${Calorias} t=${t} m=${m}><div class="atalhos">${REFS.slice(0, 4).map((r) => { const k = C.somaItens((d.itens || []).filter((i) => i.ref === r)).kcal; return html`<button key=${r} class=${'toque' + (k ? '' : ' falta')} aria-label=${`Adicionar em ${r}`} onClick=${() => ir('dieta', { add: r })}><${Comida} nome=${FIG[r]} /><span>${r}</span><small>${k ? mil(k) : 'Lançar'}</small></button>`; })}</div><//>
      <${Proximo} ir=${ir} iniciar=${iniciar} h=${h} />
      <div class="blocos">
        <button class="bloc pe toque" onClick=${() => setFolha('peso')}><span><${Ic} n="peso" t="17" f />Peso</span>${S.pesos[h] ? html`<b>${n1(S.pesos[h])}<small> kg</small></b>` : html`<b class="vz">Anotar</b>`}<${Faisca} v=${tend.map((x) => x.t)} /></button>
        <div class="bloc ag"><span><${Ic} n="agua" t="17" f />Água</span><div class="mm"><button aria-label="Tirar 250 ml" disabled=${!d.agua} onClick=${() => agua(-250)}><${Ic} n="menos" t="18" /></button><button aria-label="Somar 250 ml" onClick=${() => agua(250)}><${Ic} n="mais" t="18" /></button></div><b>${n1((d.agua || 0) / 1000)}<small> de ${n1(m.agua / 1000)} L</small></b><div class="gotas">${Array.from({ length: copos }, (_, i) => html`<i class=${i < cheios ? 'on' : ''} />`)}</div></div>
        <button class="bloc pa toque" onClick=${() => setFolha('mov')}><span><${Ic} n="passos" t="17" f />Passos e cardio</span>${d.passos ? html`<b>${mil(d.passos)}</b>` : html`<b class="vz">Anotar</b>`}<small>${d.cardio ? `${d.cardio} min de cardio` : ''}</small></button>
        <button class="bloc so toque" onClick=${() => setFolha('como')}><span><${Ic} n="sono" t="17" f />Sono e fome</span>${d.sono ? html`<b>${n1(d.sono)}<small> h</small></b>` : html`<b class="vz">Anotar</b>`}<small>${[d.fome && `fome ${d.fome}`, d.energia && `energia ${d.energia}`].filter(Boolean).join(', ')}</small></button></div>
      ${lista.length > 0 && html`<h2>O que seus dados dizem</h2><section class="cx" style="gap:0">${(todos ? lista : lista.slice(0, 2)).map((i) => html`<article key=${i.titulo} class=${'insight ' + i.tipo}><${Ic} n=${ICONE[i.tipo]} t="21" f /><h3>${i.titulo}</h3><p>${i.texto}</p>${i.acao === 'leve' && html`<button onClick=${() => setFolha('leve')}>Programar semana leve</button>`}</article>`)}</section>${lista.length > 2 && !todos && html`<button class="link" onClick=${() => setTodos(true)}>Ver mais ${lista.length - 2}</button>`}`}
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
