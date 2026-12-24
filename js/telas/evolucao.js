import { html, useState, Topo, useEffect, useRef, Folha, Num, Segmento, Linha, Colunas, Corpo as Corpo2, Vazio, Ic, aviso, mil, n1, dataCurta, reduzFoto } from '../ui.js';
import * as C from '../calc.js';
import { S, hoje, salvar, fotos, noClaude, id } from '../store.js';
import { mapaEx, ex, histEx } from '../dados.js';
import { NOMES } from '../insights.js';
import { FolhaPeso } from './hoje.js';
import { Nivel } from './nivel.js';

const PARTES = [['cintura', 'Cintura'], ['pescoco', 'Pescoço'], ['quadril', 'Quadril'], ['peito', 'Peito'], ['braco', 'Braço'], ['coxa', 'Coxa']];
const Fato = ({ n, v, s }) => html`<div class="fato"><span>${n}</span><b class=${/\d/.test(v) ? '' : 'txt'}>${v}</b>${s && html`<small>${s}</small>`}</div>`;

export function Evolucao({ ir, abrirPerfil }) {
  const [aba, setAba] = useState('nivel');
  return html`<main><${Topo} cor="carvao" titulo="Evolução" ir=${ir} abrirPerfil=${abrirPerfil} baixo=${html`<${Segmento} rotulo="Evolução" valor=${aba} mudar=${setAba} ops=${[['nivel', 'Boneco'], ['corpo', 'Corpo'], ['forca', 'Treino'], ['comida', 'Dieta']]} />`} />${aba === 'nivel' ? html`<${Nivel} ir=${ir} />` : html`<div class="miolo">${aba === 'corpo' ? html`<${Corpo} />` : aba === 'forca' ? html`<${Forca} ir=${ir} />` : html`<${Comida} />`}</div>`}</main>`;
}
function Corpo() {
  const h = hoje(), [f, setF] = useState(null), t = C.tendencia(S.pesos), r = C.ritmo(S.pesos, h), pv = C.previsao(S.pesos, S.perfil.metaPeso, h), at = C.pesoAtual(S.pesos), ini = t[0], um = S.medidas[S.medidas.length - 1], pm = S.medidas[0], gord = um && C.gorduraFita(S.perfil, um), vis = t.filter((p) => p.data > C.somaDias(h, -120));
  return html`<section class="cx"><div class="fatos"><${Fato} n="Tendência" v=${`${n1(Math.round(at * 10) / 10)} kg`} s=${t.length > 1 ? `${at - ini.t <= 0 ? '' : '+'}${n1(Math.round((at - ini.t) * 10) / 10)} kg desde ${dataCurta(ini.data)}` : 'primeira pesagem'} /><${Fato} n="Por semana" v=${r == null ? 'Sem dados' : `${r > 0 ? '+' : ''}${n1(Math.round(r * 100) / 100)} kg`} s=${r == null ? 'faltam pesagens' : `${n1(Math.round((Math.abs(r) / at) * 1000) / 10)}% do peso`} /><${Fato} n=${`Meta: ${n1(S.perfil.metaPeso)}\u00a0kg`} v=${pv?.chegou ? 'Chegou' : pv ? dataCurta(pv.data) : 'Sem previsão'} s=${pv?.data ? C.deIso(pv.data).getFullYear() : pv?.chegou ? '' : 'depende do ritmo'} /></div></section>
<section class="cx">    ${vis.length > 1 ? html`<${Linha} titulo="Tendência do peso" un="kg" extra="balança" alvo=${S.perfil.metaPeso} nomeAlvo="meta" pts=${vis.map((p) => ({ data: p.data, y: p.t, ponto: p.kg }))} /><p class="nota">Pontos claros são a balança. A linha é a tendência.</p>` : html`<${Vazio} titulo="O gráfico começa na segunda pesagem" texto="Pese todo dia ao acordar." />`}</section>
    <div class="acoes"><button class="bt" onClick=${() => setF('peso')}>Anotar peso</button><button class="bt fraco" onClick=${() => setF('med')}>Anotar medidas</button></div>
    ${um && html`<section class="cx"><h2>Medidas</h2>${gord && html`<p>Gordura estimada pela fita: <b>${n1(gord)}%</b>. Serve para comparar com você mesmo, com erro de uns 3 a 4 pontos.</p>`}<table><thead><tr><th>Parte</th><th>${dataCurta(pm.data)}</th>${S.medidas.length > 1 && html`<th>${dataCurta(um.data)}</th><th>Mudou</th>`}</tr></thead><tbody>${PARTES.filter(([k]) => um[k] || pm[k]).map(([k, n]) => html`<tr><td>${n}</td><td>${pm[k] ? n1(pm[k]) : ''}</td>${S.medidas.length > 1 && html`<td>${um[k] ? n1(um[k]) : ''}</td><td>${um[k] && pm[k] ? `${um[k] > pm[k] ? '+' : ''}${n1(um[k] - pm[k])}` : ''}</td>`}</tr>`)}</tbody></table></section>`}
    <${Fotos} />${f === 'peso' && html`<${FolhaPeso} fechar=${() => setF(null)} />`}${f === 'med' && html`<${Medir} fechar=${() => setF(null)} />`}`;
}
function Medir({ fechar }) {
  const h = hoje(), [m, setM] = useState({ ...(S.medidas.find((x) => x.data === h) || { data: h }) });
  return html`<${Folha} titulo="Medidas" fechar=${fechar} rodape=${html`<button class="bt" disabled=${!PARTES.some(([k]) => m[k])} onClick=${() => { S.medidas = S.medidas.filter((x) => x.data !== h).concat(m).sort((a, b) => (a.data < b.data ? -1 : 1)); salvar('base'); aviso('Medidas salvas'); fechar(); }}>Salvar medidas</button>`}><p class="nota">Fita reta, sem apertar, sempre no mesmo ponto. Cintura na altura do umbigo. Uma vez a cada duas semanas basta.</p><div class="dupla quebra">${PARTES.map(([k, n]) => html`<${Num} rotulo=${n} un="cm" valor=${m[k]} mudar=${(v) => setM((x) => ({ ...x, [k]: v }))} />`)}</div><//>`;
}
function Fotos() {
  const [l, setL] = useState([]), [sel, setSel] = useState(null), arq = useRef(), urls = useRef({});
  const le = () => fotos.lista().then(setL, () => {});
  useEffect(() => { if (!noClaude()) le(); return () => Object.values(urls.current).forEach(URL.revokeObjectURL); }, []);
  if (noClaude()) return html`<section class="cx"><h2>Fotos de progresso</h2><p class="nota">Disponíveis no app instalado no iPhone, onde ficam só no seu aparelho.</p></section>`;
  const u = (f) => (urls.current[f.id] ||= URL.createObjectURL(f.blob));
  return html`<section class="cx"><h2>Fotos de progresso</h2>${l.length > 1 && html`<div class="antes"><figure><img src=${u(l[0])} alt="Primeira foto" /><figcaption>${dataCurta(l[0].data)}</figcaption></figure><figure><img src=${u(l[l.length - 1])} alt="Foto mais recente" /><figcaption>${dataCurta(l[l.length - 1].data)}</figcaption></figure></div>`}
    <div class="tiras">${l.map((f) => html`<button key=${f.id} aria-label=${`Foto de ${dataCurta(f.data)}`} onClick=${() => setSel(f)}><img src=${u(f)} alt="" /></button>`)}<button class="nova" onClick=${() => arq.current.click()}><${Ic} n="camera" /><span>Nova foto</span></button></div><input ref=${arq} type="file" accept="image/*" hidden onChange=${async (e) => { const a = e.target.files[0]; e.target.value = ''; if (!a) return; try { await fotos.salvar({ id: id(), data: hoje(), blob: await reduzFoto(a, 1400) }); le(); } catch (x) { aviso(x.message || 'Não consegui salvar a foto'); } }} />
    <p class="nota">Ficam só neste aparelho. Mesma luz, mesma distância, mesma hora.</p>${sel && html`<${Folha} titulo=${dataCurta(sel.data)} fechar=${() => setSel(null)}><img class="cheia" src=${u(sel)} alt="Foto de progresso" /><button class="link perigo" onClick=${async () => { await fotos.apagar(sel.id); setSel(null); le(); }}>Apagar foto</button><//>`}</section>`;
}
function Forca({ ir }) {
  const h = hoje(), exs = mapaEx(), cont = {}; S.treinos.forEach((t) => t.itens.forEach((i) => { cont[i.ex] = (cont[i.ex] || 0) + 1; }));
  const op = Object.keys(cont).filter((e) => histEx(e).some((x) => x.melhor.kg > 0)).sort((a, b) => cont[b] - cont[a]), [e, setE] = useState(op[0]);
  if (!S.treinos.length) return html`<${Vazio} titulo="Nada para mostrar ainda" texto="Termine o primeiro treino e a sua força aparece aqui."><button class="bt" onClick=${() => ir('treino')}>Ir para o treino</button><//>`;
  const s = C.seriesPorMusculo(S.treinos, exs, C.somaDias(h, -6), h), m = Object.entries(s).sort((a, b) => b[1] - a[1]), max = Math.max(12, ...m.map((x) => x[1])), hs = e ? histEx(e).filter((x) => x.melhor.kg > 0) : [], mel = hs.reduce((a, x) => (!a || x.melhor.v > a.melhor.v ? x : a), null);
  const sem = Array.from({ length: 8 }, (_, k) => { const i = C.somaDias(C.inicioSemana(h), -7 * (7 - k)), t = S.treinos.filter((x) => x.data >= i && x.data <= C.somaDias(i, 6)); return { i, n: t.length, v: t.reduce((a, x) => a + C.volumeTreino(x), 0) }; });
  return html`${op.length > 0 && html`<label class="campo"><span>Exercício</span><span class="caixa"><select value=${e} onChange=${(x) => setE(x.target.value)}>${op.map((o) => html`<option value=${o}>${ex(o).nome}</option>`)}</select></span></label><section class="cx">
    ${hs.length > 1 ? html`<${Linha} key=${e} titulo="Força estimada (1RM)" un="kg" pts=${hs.map((x) => ({ data: x.data, y: x.melhor.v }))} />` : html`<p class="nota">Faça este exercício mais uma vez para ver a linha.</p>`}
    ${mel && html`<p>Melhor marca: <b>${n1(mel.melhor.kg)} kg x ${mel.melhor.reps}</b> em ${dataCurta(mel.data)}. Em déficit, manter a força já é ganhar.</p>`}</section>`}
    <section class="cx"><h2>Músculos nos últimos 7 dias</h2>${m.length ? html`<${Corpo2} series=${s} rotulo="Mapa dos músculos treinados" /><div class="barras">${m.map(([k, v]) => html`<div key=${k}><span>${NOMES[k] || k}</span><i><u class=${v < 4 ? 'n1' : v < 10 ? 'n2' : ''} style=${`width:${(v / max) * 100}%`} /></i><b>${n1(v)}</b></div>`)}</div><p class="nota">Músculo auxiliar conta meia série. Perto de 10 por semana já segura músculo.</p>` : html`<p class="nota">Nenhuma série nos últimos 7 dias.</p>`}</section>
    <section class="cx"><h2>Semana a semana</h2><table><thead><tr><th>Semana de</th><th>Treinos</th><th>Volume</th></tr></thead><tbody>${sem.filter((x, k) => x.n || k === 7).reverse().map((x) => html`<tr><td>${dataCurta(x.i)}</td><td>${x.n}</td><td>${mil(x.v)} kg</td></tr>`)}</tbody></table></section>`;
}
function Comida() {
  const h = hoje(), a = C.aderencia(S.diario, S.metas, h), real = C.gastoReal(S.pesos, S.diario, S.metas, h), dias = Array.from({ length: 21 }, (_, i) => { const d = C.somaDias(h, i - 20); return { data: d, y: C.somaItens(S.diario[d]?.itens).kcal || null }; }), tem = dias.some((d) => d.y);
  return html`<section class="cx"><div class="fatos"><${Fato} n="Na meta de kcal" v=${`${a.kcal} de ${a.registrados}`} s="dias registrados em 14" /><${Fato} n="Bateu proteína" v=${`${a.prot} de ${a.registrados}`} s=${a.mediaProt ? `média ${Math.round(a.mediaProt)} g` : 'sem registro'} /><${Fato} n="Gasto real" v=${real ? `${mil(real)} kcal` : 'Sem dados'} s=${real ? `fórmula: ${mil(S.metas.gasto || 0)}` : '10 dias de diário e peso'} /></div></section>
<section class="cx">    ${tem ? html`<${Colunas} titulo="Calorias por dia" un="kcal" dias=${dias} alvo=${S.metas.kcal} nomeAlvo=${`meta de ${mil(S.metas.kcal)} kcal`} />` : html`<${Vazio} titulo="Seu diário está vazio" texto="Lance as refeições de hoje e o gráfico começa." />`}</section>
    <p class="nota">O gasto real sai do que você comeu e de como o peso andou. Ele fica mais certo quanto mais completo o diário.</p>`;
}
