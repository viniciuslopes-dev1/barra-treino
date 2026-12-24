import { html, useState, Topo, useEffect, useRef, Folha, Num, Texto, Opcoes, Segmento, Comida, Ic, aviso, mil, n1, Vazio } from '../ui.js';
import * as C from '../calc.js';
import { S, hoje, salvar, mudaDia, lancar, noClaude, id } from '../store.js';
import { buscarAl, recentes, medidas } from '../dados.js';
import { bonito, listaCompras } from '../nomes.js';
import { REFS } from '../coach.js';
import { ler, produto } from '../barras.js';
import { Calorias } from './hoje.js';
import { COR_REF } from '../barra.js';

const refAgora = () => { const h = new Date().getHours(); return h < 10 ? 'Café' : h < 15 ? 'Almoço' : h < 18 ? 'Lanche' : h < 22 ? 'Jantar' : 'Ceia'; };
const nm = (i) => (i.proprio ? i.nome : bonito(i.nome));
const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'], diaSem = (iso) => (C.deIso(iso).getDay() + 6) % 7;

// Diário e cardápio usam as mesmas telas de comida; só muda onde o item é guardado.
const diario = (d) => ({
  itens: () => S.diario[d]?.itens || [], por: (ref, l) => lancar(d, ref, l), muda: (f) => mudaDia(d, (x) => { x.itens = f(x.itens); }),
});
const cardapio = (k) => {
  const le = () => Object.entries(S.plano[k] || {}).flatMap(([ref, l]) => l.map((i) => ({ ...i, ref })));
  const muda = (f) => { const o = {}; for (const { ref, ...i } of f(le())) (o[ref] ||= []).push(i); S.plano = { ...S.plano, [k]: o }; salvar('base'); };
  return { itens: le, muda, por: (ref, l) => muda((x) => x.concat(l.map((i) => ({ id: id(), ref, ...i })))) };
};

export function Dieta({ ir, opt }) {
  const [aba, setAba] = useState('dia'), [d, setD] = useState(opt?.data || hoje()), [k, setK] = useState(diaSem(hoje())), [add, setAdd] = useState(opt?.add || null), [edita, setEdita] = useState(null), [guarda, setGuarda] = useState(null), [f, setF] = useState(null);
  const plano = aba === 'plano', onde = plano ? cardapio(k) : diario(d), itens = onde.itens(), t = C.somaItens(itens), ontem = C.somaDias(d, -1), temOntem = S.diario[ontem]?.itens?.length, doPlano = cardapio(diaSem(d)).itens();
  const tira = (i) => { const l = onde.itens(); onde.muda((x) => x.filter((y) => y.id !== i.id)); setEdita(null); aviso(`${nm(i)} saiu`, () => onde.muda(() => l)); };
  return html`<main><${Topo} titulo="Dieta" ir=${ir} baixo=${html`<${Segmento} rotulo="Dieta" valor=${aba} mudar=${setAba} ops=${[['dia', 'Diário'], ['plano', 'Cardápio']]} />${!plano && html`<${Calorias} t=${t} m=${S.metas} itens=${itens} macros />`}`}>${!plano && html`<div class="troca-dia"><button class="redondo" aria-label="Dia anterior" onClick=${() => setD(ontem)}><${Ic} n="esq" t="20" /></button><b>${d === hoje() ? 'Hoje' : d === C.somaDias(hoje(), -1) ? 'Ontem' : C.deIso(d).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').replace(' de ', ' ')}</b><button class="redondo" aria-label="Próximo dia" disabled=${d >= hoje()} onClick=${() => setD(C.somaDias(d, 1))}><${Ic} n="dir" t="20" /></button></div>`}<//>
    <div class="miolo dieta">
      ${plano && html`<div class="dias7">${DIAS.map((n, i) => html`<button aria-pressed=${k === i} onClick=${() => setK(i)}>${n}</button>`)}</div>`}
      ${plano && itens.length > 0 && html`<${Calorias} t=${t} m=${S.metas} itens=${itens} macros />`}
      ${plano && !itens.length && html`<section class="cx"><${Vazio} titulo=${`${DIAS[k]}: nada planejado`} texto="Monte o que pretende comer. Daqui sai a lista de compras da semana." /><button class="bt fraco" onClick=${() => ir('coach', { texto: 'Monte um cardápio simples para a minha semana, com comida barata e fácil de achar' })}>Montar com IA</button></section>`}
      ${!plano && !itens.length && doPlano.length > 0 && html`<button class="bt" onClick=${() => { mudaDia(d, (x) => { x.itens = doPlano.map((i) => ({ ...i, id: id() })); }); aviso('Cardápio lançado no diário', () => mudaDia(d, (x) => { x.itens = []; })); }}>Lançar o cardápio de ${DIAS[diaSem(d)].toLowerCase()}</button>`}
      ${!plano && !itens.length && temOntem > 0 && html`<button class="bt fraco" onClick=${() => { mudaDia(d, (x) => { x.itens = S.diario[ontem].itens.map((i) => ({ ...i, id: id() })); }); aviso('Dia anterior copiado', () => mudaDia(d, (x) => { x.itens = []; })); }}>Repetir o dia anterior</button>`}
      ${REFS.map((r) => { const l = itens.filter((i) => i.ref === r), s = C.somaItens(l); if (r === 'Ceia' && !l.length) return null; return html`<section class=${'refeicao ' + COR_REF[r]} key=${r}><header><i /><h2>${r}</h2>${l.length > 0 && html`<b>${mil(s.kcal)}</b>`}${l.length > 1 && html`<button class="redondo" aria-label=${`Salvar ${r} como refeição pronta`} onClick=${() => setGuarda({ ref: r, itens: l })}><${Ic} n="pontos" /></button>`}<button class="redondo por" aria-label=${`Adicionar em ${r}`} onClick=${() => setAdd(r)}><${Ic} n="mais" t="22" /></button></header>
        ${l.map((i) => html`<button class="item" key=${i.id} onClick=${() => setEdita(i)}><span>${nm(i)}<small>${n1(i.q)} g, ${n1(i.p)} g de proteína</small></span><b>${mil(i.kcal)}</b></button>`)}</section>`; })}
      ${plano && html`${itens.length > 0 && html`<button class="bt fraco" onClick=${() => setF('copiar')}>Copiar ${DIAS[k].toLowerCase()} para outros dias</button>`}<button class="bt" onClick=${() => setF('compras')}><${Ic} n="carrinho" f />Lista de compras</button>`}</div>
    ${!plano && html`<div class="busca doca"><${Ic} n="busca" t="20" /><button class="nu" onClick=${() => setAdd(refAgora())}>Buscar comida</button>${!noClaude() && html`<button class="redondo" aria-label="Ler código de barras" onClick=${() => { setAdd(refAgora()); setF('barras'); }}><${Ic} n="barras" /></button>`}<button class="redondo" aria-label="Foto do prato com IA" onClick=${() => ir('coach', { foto: 1 })}><${Ic} n="camera" /></button></div>`}
    ${add && html`<${Adicionar} onde=${onde} refIni=${add} leitor=${f === 'barras'} fechar=${() => { setAdd(null); setF(null); }} ir=${ir} />`}
    ${edita && html`<${Editar} i=${edita} onde=${onde} tira=${tira} fechar=${() => setEdita(null)} />`}
    ${guarda && html`<${Guardar} g=${guarda} fechar=${() => setGuarda(null)} />`}
    ${f === 'copiar' && html`<${Copiar} k=${k} fechar=${() => setF(null)} />`}${f === 'compras' && html`<${Compras} fechar=${() => setF(null)} />`}</main>`;
}
function Copiar({ k, fechar }) {
  const [v, setV] = useState([]);
  return html`<${Folha} titulo=${`Copiar ${DIAS[k].toLowerCase()} para`} fechar=${fechar} rodape=${html`<button class="bt" disabled=${!v.length} onClick=${() => { const p = { ...S.plano }; for (const d of v) p[d] = Object.fromEntries(Object.entries(S.plano[k]).map(([r, l]) => [r, l.map((i) => ({ ...i, id: id() }))])); S.plano = p; salvar('base'); aviso('Cardápio copiado'); fechar(); }}>Copiar</button>`}><div class="dias7">${DIAS.map((n, i) => html`<button disabled=${i === k} aria-pressed=${v.includes(i)} onClick=${() => setV(v.includes(i) ? v.filter((x) => x !== i) : [...v, i])}>${n}</button>`)}</div><p class="nota">Substitui o que já estiver nesses dias.</p><//>`;
}
function Compras({ fechar }) {
  const l = listaCompras(S.plano), c = S.compras, [novo, setNovo] = useState(''), n = Object.values(S.plano).filter((d) => Object.values(d).some((x) => x.length)).length;
  const marca = (x) => { c.ok = { ...c.ok, [x]: !c.ok[x] }; salvar('base'); }, linha = (x, qt, tirar) => html`<button class="item" key=${x} aria-pressed=${!!c.ok[x]} onClick=${() => marca(x)}><span class="marca" style="flex:none">${c.ok[x] && html`<${Ic} n="ok" t="16" />`}</span><span class=${c.ok[x] ? 'riscada' : ''}>${x}</span><b>${qt}</b></button>`;
  const texto = [...l.map(([s, v]) => `${s}\n${v.filter((i) => !c.ok[i.nome]).map((i) => `- ${i.nome}: ${i.qt}`).join('\n')}`), c.extras.length ? `Outros\n${c.extras.filter((x) => !c.ok[x]).map((x) => `- ${x}`).join('\n')}` : ''].filter((x) => x.includes('\n-')).join('\n\n');
  const mandar = async () => { try { if (navigator.share && !noClaude()) await navigator.share({ text: texto }); else { await navigator.clipboard.writeText(texto); aviso('Lista copiada'); } } catch (e) { if (e.name !== 'AbortError') aviso('Não consegui compartilhar'); } };
  return html`<${Folha} cheia titulo="Lista de compras" fechar=${fechar} rodape=${texto && html`<button class="bt" onClick=${mandar}>${noClaude() ? 'Copiar lista' : 'Compartilhar lista'}</button>`}>
    ${!l.length && !c.extras.length ? html`<${Vazio} titulo="O cardápio está vazio" texto="Planeje pelo menos um dia e as quantidades aparecem aqui, somadas." />` : html`<p class="nota">Soma de ${n} ${n === 1 ? 'dia' : 'dias'} do cardápio. Arroz, feijão e carnes já estão em peso cru, por fator médio de cozimento.</p>`}
    ${l.map(([s, v]) => html`<h3 key=${s}>${s}</h3>${v.map((i) => linha(i.nome, i.qt))}`)}
    ${c.extras.length > 0 && html`<h3>Você anotou</h3>${c.extras.map((x) => linha(x, ''))}`}
    <form class="busca" onSubmit=${(e) => { e.preventDefault(); const x = novo.trim(); if (x && !c.extras.includes(x)) { c.extras = [...c.extras, x]; salvar('base'); } setNovo(''); }}><input aria-label="Outro item" placeholder="Outro item" value=${novo} onInput=${(e) => setNovo(e.target.value)} /><button class="redondo" aria-label="Adicionar item"><${Ic} n="mais" /></button></form>
    ${(Object.values(c.ok).some(Boolean) || c.extras.length > 0) && html`<button class="link" onClick=${() => { const a = { ...c }; S.compras = { ok: {}, extras: [] }; salvar('base'); aviso('Lista zerada', () => { S.compras = a; salvar('base'); }); }}>Desmarcar tudo e limpar anotados</button>`}<//>`;
}
function Guardar({ g, fechar }) {
  const [n, setN] = useState('');
  return html`<${Folha} titulo="Salvar refeição pronta" fechar=${fechar} rodape=${html`<button class="bt" disabled=${!n.trim()} onClick=${() => { S.refeicoes.push({ id: id(), nome: n.trim(), itens: g.itens.map(({ id: _, ref: __, ...r }) => r) }); salvar('base'); aviso('Refeição salva'); fechar(); }}>Salvar refeição</button>`}><${Texto} rotulo="Nome" ph="Marmita de frango" valor=${n} mudar=${setN} /><p class="nota">${g.itens.map(nm).join(', ')}</p><//>`;
}
const Quatro = ({ x }) => html`<div class="fatos quatro">${[['Calorias', mil(x.kcal)], ['Proteína', `${n1(x.p)} g`], ['Carbo', `${n1(x.c)} g`], ['Gordura', `${n1(x.g)} g`]].map(([a, b]) => html`<div class="fato"><span>${a}</span><b>${b}</b></div>`)}</div>`;
function Editar({ i, onde, tira, fechar }) {
  const [q, setQ] = useState(i.q), [ref, setRef] = useState(i.ref), k = q / i.q, r = (v) => Math.round(v * k * 10) / 10, v = { kcal: Math.round(i.kcal * k), p: r(i.p), c: r(i.c), g: r(i.g) };
  return html`<${Folha} titulo=${nm(i)} fechar=${fechar} rodape=${html`<button class="bt" disabled=${!(q > 0)} onClick=${() => { onde.muda((x) => x.map((y) => (y.id === i.id ? { ...y, q, ref, ...v } : y))); fechar(); }}>Salvar</button>`}>
    <${Num} rotulo="Quantidade" un="g" valor=${q} mudar=${setQ} />${q > 0 && html`<${Quatro} x=${v} />`}<${Opcoes} rotulo="Refeição" valor=${ref} mudar=${setRef} ops=${REFS.map((x) => [x, x])} /><button class="link perigo" onClick=${() => tira(i)}>Tirar</button><//>`;
}
function Adicionar({ onde, refIni, fechar, leitor, ir }) {
  const [ref, setRef] = useState(refIni), [b, setB] = useState(''), [al, setAl] = useState(null), [novo, setNovo] = useState(null), [cam, setCam] = useState(false), rec = recentes(), res = b.trim() ? buscarAl(b) : rec;
  useEffect(() => { if (leitor) setCam(true); }, []); // depois desta folha, para abrir por cima dela
  const poe = (itens, nome) => { onde.por(ref, itens); aviso(`${nome} em ${ref}`); };
  return html`<${Folha} cheia titulo="Adicionar comida" fechar=${fechar}>
    <div class="fichas rolar">${REFS.map((r) => html`<button aria-pressed=${ref === r} onClick=${() => setRef(r)}>${r}</button>`)}</div>
    <div class="busca"><${Ic} n="busca" t="20" /><input id="busca-al" type="search" placeholder="Arroz, frango, whey..." aria-label="Buscar alimento" value=${b} onInput=${(e) => setB(e.target.value)} />${!noClaude() && html`<button class="redondo" aria-label="Ler código de barras" onClick=${() => setCam(true)}><${Ic} n="barras" /></button>`}</div>
    ${!b && S.refeicoes.length > 0 && html`<h3>Refeições prontas</h3>${S.refeicoes.map((r) => html`<div class="item" key=${r.id}><button class="nu" onClick=${() => { poe(r.itens, r.nome); fechar(); }}><${Comida} nome=${r.itens[0]?.nome} /><span>${r.nome}<small>${r.itens.length} itens</small></span><b>${mil(C.somaItens(r.itens).kcal)}</b></button><button class="redondo" aria-label=${`Apagar ${r.nome}`} onClick=${() => { S.refeicoes = S.refeicoes.filter((x) => x.id !== r.id); salvar('base'); aviso('Refeição apagada', () => { S.refeicoes.push(r); salvar('base'); }); }}><${Ic} n="lixo" t="18" /></button></div>`)}`}
    ${!b && rec.length > 0 && html`<h3>Você comeu há pouco</h3>`}
    ${res.map((a) => { const q = a.ultima || 100; return html`<div class="item" key=${a.id}><button class="nu" onClick=${() => setAl(a)}><${Comida} nome=${a.nome} /><span>${nm(a)}<small>${mil((a.kcal * q) / 100)} kcal em ${n1(q)} g${a.rotulo ? ', média de rótulos' : ''}</small></span></button><button class="redondo" aria-label=${`Lançar ${n1(q)} g de ${nm(a)}`} onClick=${() => poe([{ fid: a.id, nome: a.nome, q, ...C.porcao(a, q) }], nm(a))}><${Ic} n="mais" t="20" /></button></div>`; })}
    ${b && !res.length && html`<${Vazio} titulo="Não achei esse alimento" texto="Cadastre pelo rótulo ou descreva para a IA." />`}
    ${!b && !rec.length && html`<p class="nota">São 627 alimentos: a tabela brasileira TACO e itens de mercado com valor médio de rótulo.</p>`}
    <button class="bt fraco" onClick=${() => setNovo({ nome: b })}>Cadastrar pelo rótulo</button>
    ${noClaude() && html`<button class="bt fraco" onClick=${() => ir('coach', { foto: 1, texto: 'Leia este rótulo e cadastre o alimento' })}>Foto do rótulo com IA</button>`}
    ${cam && html`<${Leitor} fechar=${() => setCam(false)} manual=${() => { setCam(false); setNovo({ nome: b }); }} achou=${(a) => { setCam(false); if (a.falta) { aviso(a.nome ? 'Achei, mas falta completar pelo rótulo' : 'Produto novo: copie os números do rótulo'); setNovo(a); } else { if (!a.id) { a.id = 'm' + id(); S.alimentos.push(a); salvar('base'); } setAl(a); } }} />`}
    ${al && html`<${Porcao} a=${al} ref_=${ref} fechar=${() => setAl(null)} ok=${(q) => { poe([{ fid: al.id, nome: al.nome, q, ...C.porcao(al, q) }], nm(al)); setAl(null); setB(''); }} />`}
    ${novo && html`<${Novo} ini=${novo} fechar=${() => setNovo(null)} ok=${(a) => { setNovo(null); setAl(a); }} />`}<//>`;
}
function Leitor({ achou, manual, fechar }) {
  const v = useRef(), arq = useRef(), vivo = useRef(true), [msg, setMsg] = useState(''), [cod, setCod] = useState(''), [buscando, setB] = useState(false);
  const vai = async (c) => { if (!vivo.current) return; setB(true); setMsg(''); try { const a = await produto(c); if (vivo.current) achou(a); } catch (e) { setMsg(e.message); setB(false); } };
  useEffect(() => {
    let fluxo, para = false;
    (async () => {
      try { fluxo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }); } catch { return setMsg('Sem acesso à câmera. Tire uma foto do código ou digite o número.'); }
      if (para) return fluxo.getTracks().forEach((t) => t.stop());
      const el = v.current; el.srcObject = fluxo; await el.play().catch(() => {});
      let ant = null;
      while (!para) { await new Promise((r) => setTimeout(r, 180)); if (para || el.readyState < 2) continue; const c = await ler(el, el.videoWidth, el.videoHeight).catch(() => null); if (c && c === ant) { fluxo.getTracks().forEach((t) => t.stop()); return vai(c); } if (c) ant = c; }
    })();
    return () => { para = true; vivo.current = false; fluxo?.getTracks().forEach((t) => t.stop()); };
  }, []);
  const foto = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const im = new Image(), u = URL.createObjectURL(f); im.onload = async () => { const c = await ler(im, im.naturalWidth, im.naturalHeight).catch(() => null); URL.revokeObjectURL(u); if (c) vai(c); else setMsg('Não li o código nesta foto. Chegue mais perto, com luz.'); }; im.onerror = () => setMsg('Não consegui abrir esta foto.'); im.src = u; };
  return html`<${Folha} titulo="Código de barras" fechar=${fechar}><div class="visor"><video ref=${v} muted playsinline /></div><p class="nota" role="status">${buscando ? 'Buscando o produto' : msg || 'Encaixe o código na moldura.'}</p>
    <form class="busca" onSubmit=${(e) => { e.preventDefault(); if (/^\d{8,14}$/.test(cod)) vai(cod); else setMsg('O número tem de 8 a 14 dígitos.'); }}><input id="codigo" inputmode="numeric" aria-label="Número do código" placeholder="Ou digite o número" value=${cod} onInput=${(e) => setCod(e.target.value.replace(/\D/g, ''))} /><button class="redondo" aria-label="Buscar código"><${Ic} n="busca" /></button></form>
    <div class="acoes"><button class="bt fraco" onClick=${() => arq.current.click()}>Usar foto</button><button class="bt fraco" onClick=${manual}>Cadastrar à mão</button></div><input ref=${arq} type="file" accept="image/*" capture="environment" hidden onChange=${foto} /><p class="nota">Produtos: Open Food Facts, base aberta. Confira com o rótulo.</p><//>`;
}
function Porcao({ a, ref_, ok, fechar }) {
  const [q, setQ] = useState(a.ultima || a.porcao || 100), p = q > 0 && C.porcao(a, q);
  return html`<${Folha} titulo=${nm(a)} fechar=${fechar} rodape=${html`<button class="bt" disabled=${!(q > 0)} onClick=${() => ok(q)}>Adicionar em ${ref_}</button>`}>
    <${Num} id="gramas" rotulo="Quantidade" un="g" valor=${q} mudar=${setQ} /><div class="fichas">${[...medidas(a), ['100 g', 100], ['200 g', 200]].map(([n, v]) => html`<button aria-pressed=${q === v} onClick=${() => setQ(v)}>${n}${/g$/.test(n) ? '' : html` <small>${v} g</small>`}</button>`)}</div>
    ${p && html`<${Quatro} x=${p} />`}${a.fonte && html`<p class="nota">Valores do ${a.fonte}. Confira com o rótulo.</p>`}
    ${a.proprio && html`<button class="link perigo" onClick=${() => { S.alimentos = S.alimentos.filter((x) => x.id !== a.id); salvar('base'); fechar(); }}>Apagar este alimento</button>`}<//>`;
}
function Novo({ ini, ok, fechar }) {
  const [a, setA] = useState({ nome: ini.nome || '', cod: ini.cod, base: 100, kcal: ini.kcal ?? null, p: ini.p ?? null, c: ini.c ?? null, g: ini.g ?? null }), m = (k) => (v) => setA((x) => ({ ...x, [k]: v })), bom = a.nome.trim() && a.base > 0 && [a.kcal, a.p, a.c, a.g].every((v) => v != null);
  const conta = bom ? a.p * 4 + a.c * 4 + a.g * 9 : 0, longe = bom && a.kcal > 20 && Math.abs(conta - a.kcal) > a.kcal * 0.35;
  return html`<${Folha} titulo="Cadastrar alimento" fechar=${fechar} rodape=${html`<button class="bt" disabled=${!bom} onClick=${() => { const f = 100 / a.base, r = (v) => Math.round(v * f * 10) / 10, x = { id: 'm' + id(), nome: a.nome.trim(), porcao: a.base, kcal: Math.round(a.kcal * f), p: r(a.p), c: r(a.c), g: r(a.g), proprio: 1, ...(a.cod ? { cod: a.cod } : {}) }; S.alimentos.push(x); salvar('base'); ok(x); }}>Salvar alimento</button>`}>
    <${Texto} rotulo="Nome" valor=${a.nome} mudar=${m('nome')} /><p class="nota">Copie os números do rótulo, na porção que ele usa.</p>
    <div class="dupla"><${Num} rotulo="Porção do rótulo" un="g" valor=${a.base} mudar=${m('base')} /><${Num} rotulo="Calorias" un="kcal" valor=${a.kcal} mudar=${m('kcal')} /></div>
    <div class="tripla"><${Num} rotulo="Proteína" un="g" valor=${a.p} mudar=${m('p')} /><${Num} rotulo="Carbo" un="g" valor=${a.c} mudar=${m('c')} /><${Num} rotulo="Gordura" un="g" valor=${a.g} mudar=${m('g')} /></div>${longe && html`<p class="erro">Os macros somam ${mil(conta)} kcal, longe das calorias digitadas. Confira o rótulo.</p>`}<//>`;
}
