import { html, Topo, useState, useEffect, useRef, Ic, Comida, Demo, aviso, mil, n1, reduzFoto } from '../ui.js';
import { S, salvar, id, hoje } from '../store.js';
import { ex } from '../dados.js';
import { perguntar, pronto, aplicar } from '../coach.js';
import { Chave } from './perfil.js';

const IDEIAS = [['evolucao', 'Analise minha semana e me diga uma coisa para mudar'], ['treino', 'Monte uma ficha para mim'], ['dieta', 'O que eu como agora para fechar a proteína?'], ['agenda', 'Monte um cardápio para a minha semana'], ['caderno', 'Comi 2 ovos, um pão francês e café com leite']];

/** Negrito e listas viram elementos; o resto é texto puro, nunca HTML. */
function Rico({ t }) {
  const neg = (s) => s.split(/\*\*(.+?)\*\*/g).map((p, i) => (i % 2 ? html`<b>${p}</b>` : p));
  return t.split(/\n{2,}/).map((bl) => { const ls = bl.split('\n').filter((l) => l.trim()), out = []; let ul = null;
    for (const l of ls) { const m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/); if (m) { if (!ul) out.push(ul = []); ul.push(m[1]); } else { ul = null; out.push(l.replace(/^#+\s*/, '')); } }
    return out.map((o) => (Array.isArray(o) ? html`<ul>${o.map((x) => html`<li>${neg(x)}</li>`)}</ul>` : html`<p>${neg(o)}</p>`)); });
}
const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'], BOTAO = { refeicao: 'Lançar no diário', ficha: 'Salvar ficha', metas: 'Usar estas metas', cardapio: 'Salvar cardápio', alimento: 'Salvar alimento' };
const FEITO = { ficha: 'Ficha salva', metas: 'Metas salvas', cardapio: 'Cardápio salvo em Dieta', alimento: 'Alimento salvo' };
function Cartao({ c }) {
  const usar = () => { try { aplicar(c); c.feito = 1; salvar('chat'); aviso(FEITO[c.tipo] || `Lançado em ${c.ref}`); } catch { aviso('Não consegui aplicar'); } };
  const soma = (l) => l.reduce((a, i) => ({ k: a.k + i.kcal, p: a.p + i.p }), { k: 0, p: 0 }), tot = c.tipo === 'refeicao' ? soma(c.itens) : c.tipo === 'cardapio' ? soma(c.refs.flatMap((r) => r.itens)) : null;
  const comida = (i, k) => html`<li key=${i.nome}><${Comida} nome=${i.nome} t="24" /><span>${i.nome}, ${n1(i.q)} g</span><b>${mil(i.kcal)}</b>${c.tipo === 'refeicao' && !c.feito && c.itens.length > 1 && html`<button aria-label=${`Tirar ${i.nome}`} onClick=${() => { c.itens.splice(k, 1); salvar('chat'); }}><${Ic} n="x" t="16" /></button>`}</li>`;
  const pares = (l) => l.map(([a, b]) => html`<li><span>${a}</span><b>${b}</b></li>`);
  return html`<div class="cartao"><div><h3>${c.tipo === 'ficha' ? `${c.nome}${c.alvo ? ' (troca a atual)' : ''}` : c.tipo === 'metas' ? 'Novas metas' : c.tipo === 'alimento' ? c.nome : c.tipo === 'cardapio' ? (c.dias.length === 7 ? 'Cardápio para todos os dias' : `Cardápio: ${c.dias.map((d) => DIAS[d]).join(', ')}`) : `${c.ref}${c.dia && c.dia !== hoje() ? `, dia ${c.dia.slice(8)}/${c.dia.slice(5, 7)}` : ''}`}</h3>${tot && html`<p class="nota">${mil(tot.k)} kcal, ${n1(Math.round(tot.p))} g de proteína</p>`}${c.tipo === 'alimento' && html`<p class="nota">Valores em 100 g</p>`}</div>
    ${c.tipo === 'cardapio' ? c.refs.map((r) => html`<div><h4>${r.ref}</h4><ul>${r.itens.map(comida)}</ul></div>`) : html`<ul>${c.tipo === 'ficha' ? c.itens.map((i) => html`<li><${Demo} e=${ex(i.ex)} /><span>${ex(i.ex).nome}${i.bi ? html`<br /><small>em bi-set com o próximo</small>` : ''}</span><b>${i.series} x ${i.min} a ${i.max}</b></li>`) : c.tipo === 'refeicao' ? c.itens.map(comida) : pares([['Calorias', `${mil(c.kcal)} kcal`], ['Proteína', `${n1(c.prot)} g`], ['Carboidrato', `${n1(c.carb)} g`], ['Gordura', `${n1(c.gord)} g`]])}</ul>`}
    ${c.feito ? html`<p class="feito"><${Ic} n="ok" t="18" f />${c.tipo === 'refeicao' ? 'Lançado' : 'Aplicado'}</p>` : html`<button class="bt" onClick=${usar}>${BOTAO[c.tipo]}</button>`}</div>`;
}
// A resposta em andamento vive fora da tela: trocar de aba não perde nada.
const viva = { texto: '', on: false, ctl: null, tick: null, pega: null, volta: null };

export function Coach({ opt }) {
  const [t, setT] = useState(opt?.texto || ''), [img, setImg] = useState(null), [erro, setErro] = useState(''), [chave, setChave] = useState(false), [, tick] = useState(0), arq = useRef(), fim = useRef();
  viva.tick = () => tick((n) => n + 1);
  // Se a resposta falhou com a tela fechada, a mensagem e o erro esperam aqui.
  const pega = () => { const v = viva.volta; if (!v) return; viva.volta = null; setErro(v.erro); if (v.texto) setT(v.texto); if (v.foto) setImg({ blob: v.foto, url: URL.createObjectURL(v.foto) }); };
  viva.pega = pega;
  useEffect(() => { pega(); return () => { viva.tick = viva.pega = null; }; }, []);
  useEffect(() => { fim.current?.scrollIntoView({ block: 'end' }); }, [S.chat.length, viva.on, viva.texto.length >> 6]);
  useEffect(() => { if (opt?.foto) aviso('Toque na câmera para mandar a foto'); }, []);
  const mandar = async (texto) => {
    texto = texto.trim();
    if (viva.on || (!texto && !img)) return;
    if (!pronto()) return setChave(true);
    const foto = img?.blob; setErro(''); setT(''); setImg(null);
    S.chat.push({ id: id(), de: 'eu', texto: texto || 'O que tem neste prato? Estime e proponha o lançamento.', foto: !!foto });
    const cartoes = []; Object.assign(viva, { texto: '', on: true, ctl: new AbortController() }); salvar('chat');
    try {
      const r = await perguntar({ mensagens: S.chat, imagem: foto, sinal: viva.ctl.signal, onTexto: (x) => { viva.texto = x; viva.tick?.(); }, propor: (c) => cartoes.push(c) });
      S.chat.push({ id: id(), de: 'ia', texto: r || (cartoes.length ? 'Confira e aplique:' : 'Não veio resposta. Tente de novo.'), cartoes });
    } catch (e) {
      if (viva.ctl.signal.aborted) { if (viva.texto || cartoes.length) S.chat.push({ id: id(), de: 'ia', texto: viva.texto || 'Parei aqui.', cartoes }); }
      else {
        const msg = e?.message || 'A IA não respondeu. Tente de novo.';
        // O que já chegou fica na conversa; sem nada, a pergunta volta para a caixa.
        if (viva.texto || cartoes.length) { S.chat.push({ id: id(), de: 'ia', texto: viva.texto || 'Confira e aplique:', cartoes }); viva.volta = { erro: `A resposta parou no meio. ${msg}` }; }
        else { const u = S.chat.pop(); viva.volta = { erro: msg, texto: u.texto, foto }; }
        viva.pega?.();
      }
    } finally { viva.on = false; viva.texto = ''; salvar('chat'); viva.tick?.(); }
  };
  return html`<main class="coach"><${Topo} titulo="Coach">${S.chat.length > 0 && !viva.on && html`<button class="link" onClick=${() => { const a = S.chat; S.chat = []; salvar('chat'); aviso('Conversa limpa', () => { S.chat = a; salvar('chat'); }); }}>Limpar</button>`}<//>
    <div class="conversa">${!S.chat.length && html`<div class="abre"><p>Eu vejo seus treinos, seu diário e seu peso. Pergunte, descreva o que comeu ou mande foto do prato.</p><div class="lista">${IDEIAS.map(([ic, i]) => html`<button class="item" onClick=${() => mandar(i)}><${Ic} n=${ic} t="23" /><span>${i}</span><${Ic} n="dir" t="16" /></button>`)}</div>${!pronto() && html`<p class="nota">Para a IA responder, falta ligar a sua chave. <button class="link" onClick=${() => setChave(true)}>Ligar a IA</button></p>`}</div>`}
      ${S.chat.map((m) => html`<div key=${m.id} class=${'msg ' + m.de}>${m.foto && html`<p class="nota">Foto enviada</p>`}<${Rico} t=${m.texto} />${(m.cartoes || []).map((c) => html`<${Cartao} key=${c.id} c=${c} />`)}</div>`)}
      ${viva.on && html`<div class="msg ia" aria-live="polite">${viva.texto ? html`<${Rico} t=${viva.texto} />` : html`<p class="nota pensa">Olhando seus dados</p>`}</div>`}
      ${erro && html`<p class="erro" role="alert">${erro}</p>`}<div ref=${fim} class="fim" /></div>
    <form class="escreve" onSubmit=${(e) => { e.preventDefault(); mandar(t); }}>${img && html`<div class="mini"><img src=${img.url} alt="Foto do prato" /><button type="button" aria-label="Tirar foto" onClick=${() => setImg(null)}><${Ic} n="x" t="16" /></button></div>`}
      <button type="button" class="redondo" aria-label="Mandar foto do prato" onClick=${() => arq.current.click()}><${Ic} n="camera" /></button><input ref=${arq} type="file" accept="image/*" hidden onChange=${async (e) => { const a = e.target.files[0]; e.target.value = ''; if (!a) return; try { const blob = await reduzFoto(a, 1200); setImg({ blob, url: URL.createObjectURL(blob) }); } catch (x) { setErro(x.message); } }} />
      <textarea id="pergunta" rows="1" aria-label="Mensagem" placeholder="Pergunte ou diga o que comeu" value=${t} onInput=${(e) => { setT(e.target.value); e.target.style.height = 'auto'; e.target.style.height = `${Math.min(140, e.target.scrollHeight)}px`; }} />
      ${viva.on ? html`<button type="button" class="redondo cheio" aria-label="Parar" onClick=${() => viva.ctl.abort()}><${Ic} n="parar" /></button>` : html`<button class="redondo cheio" aria-label="Enviar" disabled=${!t.trim() && !img}><${Ic} n="enviar" /></button>`}</form>
    ${chave && html`<${Chave} fechar=${() => setChave(false)} />`}</main>`;
}
