import { html, useState, Folha, Num, Opcoes, Barra, Medidor, COR_REF, Ic, aviso, mil, n1, dataLonga } from '../ui.js';
import * as C from '../calc.js';
import { S, hoje, salvar, mudaDia } from '../store.js';
import { mapaEx } from '../dados.js';
import { insights } from '../insights.js';
import { REFS } from '../coach.js';

export const partesDia = (itens = []) => REFS.map((r) => ({ nome: r, cor: COR_REF[r], v: C.somaItens(itens.filter((i) => i.ref === r)).kcal }));

export function Hoje({ ir, abrirPerfil, iniciar }) {
  const h = hoje(), d = S.diario[h] || {}, t = C.somaItens(d.itens), m = S.metas, resta = Math.round(m.kcal - t.kcal);
  const partes = partesDia(d.itens), [folha, setFolha] = useState(null), [todos, setTodos] = useState(false);
  const rot = C.proximaRotina(S.rotinas, S.treinos), feito = S.treinos.find((x) => x.data === h), lista = insights(S, mapaEx(), h), seq = C.sequencia(S.diario, h), peso = S.pesos[h];
  const agua = (v) => mudaDia(h, (x) => { x.agua = Math.max(0, (x.agua || 0) + v); });
  return html`<main><section class="campo-azul"><header class="topo"><div><p>${dataLonga(h)}</p>${seq > 1 && html`<p class="seq">${seq} dias seguidos no diário</p>`}</div><button class="redondo" aria-label="Perfil e metas" onClick=${abrirPerfil}><${Ic} n="perfil" /></button></header>
      <h1 class="placar"><b>${mil(Math.abs(resta))}</b> <span>kcal ${resta >= 0 ? 'para comer hoje' : 'acima da meta'}</span></h1>
      <button class="nu" aria-label="Abrir dieta" onClick=${() => ir('dieta')}><${Barra} partes=${partes} meta=${m.kcal} rotulo=${`${mil(t.kcal)} de ${mil(m.kcal)} kcal`} /></button>
      <ul class="legenda">${partes.filter((p) => p.v > 0).map((p) => html`<li key=${p.nome}><i class=${p.cor} />${p.nome} ${mil(p.v)}</li>`)}${!t.kcal && html`<li>A barra está vazia. Cada refeição entra como uma anilha.</li>`}</ul>
      <div class="medidores"><${Medidor} nome="Proteína" v=${t.p} meta=${m.prot} /><${Medidor} nome="Carbo" v=${t.c} meta=${m.carb} /><${Medidor} nome="Gordura" v=${t.g} meta=${m.gord} /></div></section>
    <div class="miolo">
      <section class="chamada">${S.ativo ? html`<div><h2>${S.ativo.nome}</h2><p>Treino em andamento</p></div><button class="bt" onClick=${() => ir('sessao')}>Continuar</button>`
        : feito ? html`<div><h2>Treino feito</h2><p>${feito.nome}, ${mil(C.volumeTreino(feito))} kg levantados</p></div><button class="bt fraco" onClick=${() => ir('treino')}>Ver</button>`
        : rot ? html`<div><h2>${rot.nome}</h2><p>${rot.itens.length} exercícios, é a próxima da sua ordem</p></div><button class="bt" onClick=${() => iniciar(rot)}>Treinar</button>`
        : html`<div><h2>Monte sua primeira ficha</h2><p>Do zero ou com a IA</p></div><button class="bt" onClick=${() => ir('treino')}>Montar</button>`}</section>
      <section class="registros"><h2>Registrar</h2>
        <button onClick=${() => setFolha('peso')}><span>Peso</span><b>${peso ? `${n1(peso)} kg` : 'Anotar'}</b></button>
        <div><span>Água</span><b>${n1((d.agua || 0) / 1000)} de ${n1(m.agua / 1000)} L</b><span class="mm"><button aria-label="Tirar 250 ml" disabled=${!d.agua} onClick=${() => agua(-250)}><${Ic} n="menos" t="18" /></button><button aria-label="Somar 250 ml" onClick=${() => agua(250)}><${Ic} n="mais" t="18" /></button></span></div>
        <button onClick=${() => setFolha('mov')}><span>Passos e cardio</span><b>${d.passos || d.cardio ? [d.passos && `${mil(d.passos)} passos`, d.cardio && `${d.cardio} min`].filter(Boolean).join(', ') : 'Anotar'}</b></button>
        <button onClick=${() => setFolha('como')}><span>Sono, fome e energia</span><b>${d.sono || d.fome || d.energia ? [d.sono && `${n1(d.sono)} h`, d.fome && `fome ${d.fome}`, d.energia && `energia ${d.energia}`].filter(Boolean).join(', ') : 'Anotar'}</b></button></section>
      ${lista.length > 0 && html`<section><h2>O que seus dados dizem</h2>${(todos ? lista : lista.slice(0, 2)).map((i) => html`<article key=${i.titulo} class=${'insight ' + i.tipo}><h3>${i.titulo}</h3><p>${i.texto}</p></article>`)}${lista.length > 2 && !todos && html`<button class="link" onClick=${() => setTodos(true)}>Ver mais ${lista.length - 2}</button>`}</section>`}
    </div>
    ${folha === 'peso' && html`<${FolhaPeso} fechar=${() => setFolha(null)} />`}${folha === 'mov' && html`<${FolhaMov} fechar=${() => setFolha(null)} />`}${folha === 'como' && html`<${FolhaComo} fechar=${() => setFolha(null)} />`}</main>`;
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
