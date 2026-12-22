import { html, useState, Folha, Num, Texto, Opcoes, Barra, Medidor, COR_REF, Ic, aviso, mil, n1, dataLonga, Vazio } from '../ui.js';
import * as C from '../calc.js';
import { S, hoje, salvar, mudaDia, lancar, id } from '../store.js';
import { buscarAl, recentes, medidas } from '../dados.js';
import { REFS } from '../coach.js';
import { partesDia } from './hoje.js';

const refAgora = () => { const h = new Date().getHours(); return h < 10 ? 'Café' : h < 15 ? 'Almoço' : h < 18 ? 'Lanche' : h < 22 ? 'Jantar' : 'Ceia'; };

export function Dieta({ ir }) {
  const [d, setD] = useState(hoje()), [add, setAdd] = useState(null), [edita, setEdita] = useState(null), [guarda, setGuarda] = useState(null);
  const itens = S.diario[d]?.itens || [], t = C.somaItens(itens), m = S.metas, ontem = C.somaDias(d, -1), temOntem = S.diario[ontem]?.itens?.length;
  const tira = (i) => { const pos = itens.indexOf(i); mudaDia(d, (x) => { x.itens = x.itens.filter((y) => y.id !== i.id); }); setEdita(null); aviso(`${i.nome.split(',')[0]} saiu do diário`, () => mudaDia(d, (x) => x.itens.splice(pos, 0, i))); };
  return html`<main><section class="campo-azul baixo"><header class="topo dias"><button class="redondo" aria-label="Dia anterior" onClick=${() => setD(ontem)}><${Ic} n="esq" /></button><h1>${d === hoje() ? 'Hoje' : d === C.somaDias(hoje(), -1) ? 'Ontem' : dataLonga(d)}</h1><button class="redondo" aria-label="Próximo dia" disabled=${d >= hoje()} onClick=${() => setD(C.somaDias(d, 1))}><${Ic} n="dir" /></button></header>
    <p class="linha-kcal"><b>${mil(t.kcal)}</b> de ${mil(m.kcal)} kcal</p><${Barra} partes=${partesDia(itens)} meta=${m.kcal} rotulo=${`${mil(t.kcal)} de ${mil(m.kcal)} kcal`} />
    <div class="medidores"><${Medidor} nome="Proteína" v=${t.p} meta=${m.prot} /><${Medidor} nome="Carbo" v=${t.c} meta=${m.carb} /><${Medidor} nome="Gordura" v=${t.g} meta=${m.gord} /></div></section>
    <div class="miolo"><div class="acoes"><button class="bt" onClick=${() => setAdd(refAgora())}>Adicionar comida</button><button class="bt fraco" onClick=${() => ir('coach')}>Foto ou texto com IA</button></div>
    ${!itens.length && temOntem > 0 && html`<button class="link" onClick=${() => { mudaDia(d, (x) => { x.itens = S.diario[ontem].itens.map((i) => ({ ...i, id: id() })); }); aviso('Dia anterior copiado'); }}>Copiar as refeições do dia anterior</button>`}
    ${REFS.map((r) => { const l = itens.filter((i) => i.ref === r), s = C.somaItens(l); if (r === 'Ceia' && !l.length) return null; return html`<section class="refeicao" key=${r}><header><h2><i class=${COR_REF[r]} />${r}</h2><span>${l.length ? `${mil(s.kcal)} kcal, ${n1(Math.round(s.p))} g prot` : ''}</span><button class="redondo" aria-label=${`Adicionar em ${r}`} onClick=${() => setAdd(r)}><${Ic} n="mais" /></button></header>
      ${l.map((i) => html`<button class="item" key=${i.id} onClick=${() => setEdita(i)}><span>${i.nome}<small>${n1(i.q)} g, ${n1(i.p)} g de proteína</small></span><b>${mil(i.kcal)}</b></button>`)}
      ${l.length > 1 && html`<button class="link" onClick=${() => setGuarda({ ref: r, itens: l })}>Salvar como refeição pronta</button>`}</section>`; })}</div>
    ${add && html`<${Adicionar} data=${d} refIni=${add} fechar=${() => setAdd(null)} />`}
    ${edita && html`<${Editar} i=${edita} data=${d} tira=${tira} fechar=${() => setEdita(null)} />`}
    ${guarda && html`<${Guardar} g=${guarda} fechar=${() => setGuarda(null)} />`}</main>`;
}
function Guardar({ g, fechar }) {
  const [n, setN] = useState('');
  return html`<${Folha} titulo="Salvar refeição pronta" fechar=${fechar} rodape=${html`<button class="bt" disabled=${!n.trim()} onClick=${() => { S.refeicoes.push({ id: id(), nome: n.trim(), itens: g.itens.map(({ id: _, ref: __, ...r }) => r) }); salvar('base'); aviso('Refeição salva'); fechar(); }}>Salvar refeição</button>`}><${Texto} rotulo="Nome" ph="Marmita de frango" valor=${n} mudar=${setN} /><p class="nota">${g.itens.map((i) => i.nome.split(',')[0]).join(', ')}</p><//>`;
}
function Editar({ i, data, tira, fechar }) {
  const [q, setQ] = useState(i.q), [ref, setRef] = useState(i.ref), k = q / i.q, r = (v) => Math.round(v * k * 10) / 10;
  return html`<${Folha} titulo=${i.nome} fechar=${fechar} rodape=${html`<button class="bt" disabled=${!(q > 0)} onClick=${() => { mudaDia(data, (x) => { x.itens = x.itens.map((y) => (y.id === i.id ? { ...y, q, ref, kcal: Math.round(i.kcal * k), p: r(i.p), c: r(i.c), g: r(i.g) } : y)); }); fechar(); }}>Salvar</button>`}>
    <${Num} rotulo="Quantidade" un="g" valor=${q} mudar=${setQ} /><${Opcoes} rotulo="Refeição" valor=${ref} mudar=${setRef} ops=${REFS.map((x) => [x, x])} />
    ${q > 0 && html`<p class="conta"><b>${mil(i.kcal * k)} kcal</b>, ${n1(r(i.p))} g prot, ${n1(r(i.c))} g carbo, ${n1(r(i.g))} g gordura</p>`}<button class="link perigo" onClick=${() => tira(i)}>Tirar do diário</button><//>`;
}
function Adicionar({ data, refIni, fechar }) {
  const [ref, setRef] = useState(refIni), [b, setB] = useState(''), [al, setAl] = useState(null), [novo, setNovo] = useState(false), rec = recentes(), res = b.trim() ? buscarAl(b) : rec;
  const poe = (itens, nome) => { lancar(data, ref, itens); aviso(`${nome} em ${ref}`); };
  return html`<${Folha} titulo="Adicionar comida" fechar=${fechar}>
    <${Opcoes} rotulo="Refeição" valor=${ref} mudar=${setRef} ops=${REFS.map((x) => [x, x])} />
    <label class="busca"><${Ic} n="busca" /><input id="busca-al" type="search" placeholder="Arroz, frango, whey..." aria-label="Buscar alimento" value=${b} onInput=${(e) => setB(e.target.value)} /></label>
    ${!b && S.refeicoes.length > 0 && html`<h3>Refeições prontas</h3>${S.refeicoes.map((r) => html`<div class="item" key=${r.id}><button class="nu" onClick=${() => { poe(r.itens, r.nome); fechar(); }}><span>${r.nome}<small>${r.itens.length} itens</small></span><b>${mil(C.somaItens(r.itens).kcal)}</b></button><button class="redondo" aria-label=${`Apagar ${r.nome}`} onClick=${() => { S.refeicoes = S.refeicoes.filter((x) => x.id !== r.id); salvar('base'); aviso('Refeição apagada', () => { S.refeicoes.push(r); salvar('base'); }); }}><${Ic} n="lixo" t="18" /></button></div>`)}`}
    ${!b && rec.length > 0 && html`<h3>Você comeu há pouco</h3>`}
    ${res.map((a) => html`<button class="item" key=${a.id} onClick=${() => setAl(a)}><span>${a.nome}<small>${n1(a.p)} g de proteína em 100 g${a.rotulo ? ', valor médio de rótulo' : ''}</small></span><b>${mil(a.kcal)}</b></button>`)}
    ${b && !res.length && html`<${Vazio} titulo="Não achei esse alimento" texto="Cadastre pelo rótulo ou descreva para a IA." />`}
    ${!b && !rec.length && html`<p class="nota">São 627 alimentos: a tabela brasileira TACO e itens de mercado com valor médio de rótulo.</p>`}
    <button class="bt fraco" onClick=${() => setNovo(true)}>Cadastrar alimento</button>
    ${al && html`<${Porcao} a=${al} ref_=${ref} fechar=${() => setAl(null)} ok=${(q) => { poe([{ fid: al.id, nome: al.nome, q, ...C.porcao(al, q) }], al.nome.split(',')[0]); setAl(null); setB(''); }} />`}
    ${novo && html`<${Novo} nome=${b} fechar=${() => setNovo(false)} ok=${(a) => { setNovo(false); setAl(a); }} />`}<//>`;
}
function Porcao({ a, ref_, ok, fechar }) {
  const [q, setQ] = useState(a.ultima || a.porcao || 100), p = q > 0 && C.porcao(a, q);
  return html`<${Folha} titulo=${a.nome} fechar=${fechar} rodape=${html`<button class="bt" disabled=${!(q > 0)} onClick=${() => ok(q)}>Adicionar em ${ref_}</button>`}>
    <${Num} id="gramas" rotulo="Quantidade" un="g" valor=${q} mudar=${setQ} /><div class="fichas">${[...medidas(a), ['100 g', 100], ['200 g', 200]].map(([n, v]) => html`<button aria-pressed=${q === v} onClick=${() => setQ(v)}>${n}${/g$/.test(n) ? '' : html` <small>${v} g</small>`}</button>`)}</div>
    ${p && html`<p class="conta"><b>${mil(p.kcal)} kcal</b>, ${n1(p.p)} g prot, ${n1(p.c)} g carbo, ${n1(p.g)} g gordura</p>`}
    ${a.proprio && html`<button class="link perigo" onClick=${() => { S.alimentos = S.alimentos.filter((x) => x.id !== a.id); salvar('base'); fechar(); }}>Apagar este alimento</button>`}<//>`;
}
function Novo({ nome, ok, fechar }) {
  const [a, setA] = useState({ nome, base: 100, kcal: null, p: null, c: null, g: null }), m = (k) => (v) => setA({ ...a, [k]: v }), bom = a.nome.trim() && a.base > 0 && [a.kcal, a.p, a.c, a.g].every((v) => v != null);
  return html`<${Folha} titulo="Cadastrar alimento" fechar=${fechar} rodape=${html`<button class="bt" disabled=${!bom} onClick=${() => { const f = 100 / a.base, r = (v) => Math.round(v * f * 10) / 10, x = { id: 'm' + id(), nome: a.nome.trim(), porcao: a.base, kcal: Math.round(a.kcal * f), p: r(a.p), c: r(a.c), g: r(a.g), proprio: 1 }; S.alimentos.push(x); salvar('base'); ok(x); }}>Salvar alimento</button>`}>
    <${Texto} rotulo="Nome" valor=${a.nome} mudar=${m('nome')} /><p class="nota">Copie os números do rótulo, na porção que ele usa.</p>
    <div class="dupla"><${Num} rotulo="Porção do rótulo" un="g" valor=${a.base} mudar=${m('base')} /><${Num} rotulo="Calorias" un="kcal" valor=${a.kcal} mudar=${m('kcal')} /></div>
    <div class="tripla"><${Num} rotulo="Proteína" un="g" valor=${a.p} mudar=${m('p')} /><${Num} rotulo="Carbo" un="g" valor=${a.c} mudar=${m('c')} /><${Num} rotulo="Gordura" un="g" valor=${a.g} mudar=${m('g')} /></div><//>`;
}
