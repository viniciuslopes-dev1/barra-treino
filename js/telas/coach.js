import { html, useState, useEffect, useRef, Ic, aviso, mil, n1, reduzFoto } from '../ui.js';
import { S, salvar, id } from '../store.js';
import { ex } from '../dados.js';
import { perguntar, pronto, aplicar } from '../coach.js';
import { Chave } from './perfil.js';

const IDEIAS = ['Analise minha semana e me diga uma coisa para mudar', 'Monte uma ficha para mim', 'O que eu como agora para fechar a proteína?', 'Comi 2 ovos, um pão francês e café com leite'];

/** Negrito e listas viram elementos; o resto é texto puro, nunca HTML. */
function Rico({ t }) {
  const neg = (s) => s.split(/\*\*(.+?)\*\*/g).map((p, i) => (i % 2 ? html`<b>${p}</b>` : p));
  return t.split(/\n{2,}/).map((bl) => { const ls = bl.split('\n').filter((l) => l.trim()), out = []; let ul = null;
    for (const l of ls) { const m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/); if (m) { if (!ul) out.push(ul = []); ul.push(m[1]); } else { ul = null; out.push(l.replace(/^#+\s*/, '')); } }
    return out.map((o) => (Array.isArray(o) ? html`<ul>${o.map((x) => html`<li>${neg(x)}</li>`)}</ul>` : html`<p>${neg(o)}</p>`)); });
}
function Cartao({ c, m }) {
  const usar = () => { try { aplicar(c); c.feito = 1; salvar('chat'); aviso(c.tipo === 'refeicao' ? `Lançado em ${c.ref}` : c.tipo === 'ficha' ? 'Ficha salva' : 'Metas salvas'); } catch { aviso('Não consegui aplicar'); } };
  const tot = c.tipo === 'refeicao' && c.itens.reduce((a, i) => ({ k: a.k + i.kcal, p: a.p + i.p }), { k: 0, p: 0 });
  return html`<div class="cartao"><h3>${c.tipo === 'ficha' ? `${c.nome}${c.alvo ? ' (troca a atual)' : ''}` : c.tipo === 'refeicao' ? `${c.ref}: ${mil(tot.k)} kcal, ${n1(Math.round(tot.p))} g prot` : 'Novas metas'}</h3>
    <ul>${c.tipo === 'ficha' ? c.itens.map((i) => html`<li><span>${ex(i.ex).nome}</span><b>${i.series} x ${i.min} a ${i.max}</b></li>`) : c.tipo === 'refeicao' ? c.itens.map((i, k) => html`<li key=${i.nome}><span>${i.nome}, ${n1(i.q)} g</span><b>${mil(i.kcal)}</b>${!c.feito && c.itens.length > 1 && html`<button aria-label=${`Tirar ${i.nome}`} onClick=${() => { c.itens.splice(k, 1); salvar('chat'); }}><${Ic} n="x" t="16" /></button>`}</li>`) : [['Calorias', `${mil(c.kcal)} kcal`], ['Proteína', `${c.prot} g`], ['Carboidrato', `${c.carb} g`], ['Gordura', `${c.gord} g`]].map(([a, b]) => html`<li><span>${a}</span><b>${b}</b></li>`)}</ul>
    ${c.feito ? html`<p class="feito"><${Ic} n="ok" t="18" /> Aplicado</p>` : html`<button class="bt" onClick=${usar}>${c.tipo === 'refeicao' ? 'Lançar no diário' : c.tipo === 'ficha' ? 'Salvar ficha' : 'Usar estas metas'}</button>`}</div>`;
}
// A resposta em andamento vive fora da tela: trocar de aba não perde nada.
const viva = { texto: '', on: false, ctl: null, tick: null };

export function Coach() {
  const [t, setT] = useState(''), [img, setImg] = useState(null), [erro, setErro] = useState(''), [chave, setChave] = useState(false), [, tick] = useState(0), arq = useRef(), fim = useRef();
  viva.tick = () => tick((n) => n + 1);
  useEffect(() => () => { viva.tick = null; }, []);
  useEffect(() => { fim.current?.scrollIntoView({ block: 'end' }); }, [S.chat.length, viva.on, viva.texto.length >> 6]);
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
      else { setErro(e?.message || 'A IA não respondeu. Tente de novo.'); const u = S.chat.pop(); setT(u.texto); if (foto) setImg({ blob: foto, url: URL.createObjectURL(foto) }); }
    } finally { viva.on = false; viva.texto = ''; salvar('chat'); viva.tick?.(); }
  };
  return html`<main class="coach"><header class="cab"><h1>Coach</h1>${S.chat.length > 0 && !viva.on && html`<button class="link" onClick=${() => { const a = S.chat; S.chat = []; salvar('chat'); aviso('Conversa limpa', () => { S.chat = a; salvar('chat'); }); }}>Limpar</button>`}</header>
    <div class="conversa">${!S.chat.length && html`<div class="abre"><p>Eu vejo seus treinos, seu diário e seu peso. Pergunte, descreva o que comeu ou mande foto do prato.</p>${IDEIAS.map((i) => html`<button onClick=${() => mandar(i)}>${i}</button>`)}${!pronto() && html`<p class="nota">Para a IA responder, falta ligar a sua chave. <button class="link" onClick=${() => setChave(true)}>Ligar a IA</button></p>`}</div>`}
      ${S.chat.map((m) => html`<div key=${m.id} class=${'msg ' + m.de}>${m.foto && html`<p class="nota">Foto enviada</p>`}<${Rico} t=${m.texto} />${(m.cartoes || []).map((c) => html`<${Cartao} key=${c.id} c=${c} />`)}</div>`)}
      ${viva.on && html`<div class="msg ia" aria-live="polite">${viva.texto ? html`<${Rico} t=${viva.texto} />` : html`<p class="nota pensa">Olhando seus dados</p>`}</div>`}
      ${erro && html`<p class="erro" role="alert">${erro}</p>`}<div ref=${fim} class="fim" /></div>
    <form class="escreve" onSubmit=${(e) => { e.preventDefault(); mandar(t); }}>${img && html`<div class="mini"><img src=${img.url} alt="Foto do prato" /><button type="button" aria-label="Tirar foto" onClick=${() => setImg(null)}><${Ic} n="x" t="16" /></button></div>`}
      <button type="button" class="redondo" aria-label="Mandar foto do prato" onClick=${() => arq.current.click()}><${Ic} n="camera" /></button><input ref=${arq} type="file" accept="image/*" hidden onChange=${async (e) => { const a = e.target.files[0]; e.target.value = ''; if (!a) return; try { const blob = await reduzFoto(a, 1200); setImg({ blob, url: URL.createObjectURL(blob) }); } catch (x) { setErro(x.message); } }} />
      <textarea id="pergunta" rows="1" aria-label="Mensagem" placeholder="Pergunte ou diga o que comeu" value=${t} onInput=${(e) => { setT(e.target.value); e.target.style.height = 'auto'; e.target.style.height = `${Math.min(140, e.target.scrollHeight)}px`; }} />
      ${viva.on ? html`<button type="button" class="redondo cheio" aria-label="Parar" onClick=${() => viva.ctl.abort()}><${Ic} n="parar" /></button>` : html`<button class="redondo cheio" aria-label="Enviar" disabled=${!t.trim() && !img}><${Ic} n="enviar" /></button>`}</form>
    ${chave && html`<${Chave} fechar=${() => setChave(false)} />`}</main>`;
}
