import { html, useState, useEffect, useRef } from '../vendor/preact-htm.js';
import { deIso, isoDe, n1 } from './calc.js';
import { TRACOS, CHEIOS, COMIDA } from './arte.js';
import { BONECO } from './boneco.js';
import { S } from './store.js';
import { figura } from './nomes.js';
export { html, useState, useEffect, useRef };
export { n1 };

/** Traço por padrão; `f` usa a versão cheia (aba ativa, ícones de cartão). */
export const Ic = ({ n, t = 22, f }) => html`<svg class="ic" width=${t} height=${t} viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d=${(f && CHEIOS[n]) || TRACOS[n]} /></svg>`;
export const Comida = ({ nome, t = 28 }) => html`<span class="comida" aria-hidden="true"><svg width=${t} height=${t} viewBox="0 0 32 32" dangerouslySetInnerHTML=${{ __html: COMIDA[figura(nome)] }} /></span>`;

export const dataCurta = (iso) => deIso(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '').replace(' de ', ' ');
export const dataLonga = (iso) => { const t = deIso(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1); };
export const mil = (v) => Math.round(v).toLocaleString('pt-BR', { useGrouping: 'always' });
export const lerNum = (s) => { const v = parseFloat(String(s).replace(',', '.')); return Number.isFinite(v) ? v : null; };
export const relogio = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;

// ---------- Folha que sobe do rodapé ----------

export function Folha({ titulo, fechar, children, rodape, cheia }) {
  const r = useRef();
  useEffect(() => { const d = r.current; if (!d.open) d.showModal(); return () => d.open && d.close(); }, []);
  return html`<dialog ref=${r} class=${"folha" + (cheia ? " cheia" : "")} aria-label=${titulo} onCancel=${(e) => { if (e.target !== r.current) return; e.preventDefault(); fechar(); }} onClick=${(e) => e.target === r.current && fechar()}>
    <div class="folha-in">
      <header><h2>${titulo}</h2><button class="redondo cinza" aria-label="Fechar" onClick=${fechar}><${Ic} n="x" t="16" /></button></header>
      <div class="folha-corpo">${children}</div>
      ${rodape && html`<footer>${rodape}</footer>`}
    </div>
  </dialog>`;
}
export function Confirma({ titulo, texto, acao, fazer, fechar }) {
  return html`<${Folha} titulo=${titulo} fechar=${fechar} rodape=${html`<button class="bt perigo" onClick=${() => { fechar(); fazer(); }}>${acao}</button>`}><p>${texto}</p><//>`;
}

/** Campo numérico que aceita vírgula e só devolve número válido ou null. */
export function Num({ rotulo, valor, mudar, un, ph, id, auto }) {
  const [t, setT] = useState(valor == null ? '' : String(valor).replace('.', ','));
  const ult = useRef(valor);
  useEffect(() => { if (valor !== ult.current) { ult.current = valor; setT(valor == null ? '' : String(valor).replace('.', ',')); } }, [valor]);
  return html`<label class="campo"><span>${rotulo}</span><span class="caixa"><input id=${id} inputmode="decimal" autocomplete="off" autofocus=${auto} placeholder=${ph} value=${t}
    onInput=${(e) => { const s = e.target.value.replace(/[^\d.,]/g, ''); e.target.value = s; setT(s); ult.current = lerNum(s); mudar(ult.current); }} />${un && html`<i>${un}</i>`}</span></label>`;
}
export const Texto = ({ rotulo, valor, mudar, ph, tipo = 'text', id }) => html`<label class="campo"><span>${rotulo}</span><span class="caixa"><input id=${id} type=${tipo} autocomplete="off" placeholder=${ph} value=${valor || ''} onInput=${(e) => mudar(e.target.value)} /></span></label>`;
export const Opcoes = ({ rotulo, valor, mudar, ops, coluna }) => html`<fieldset class=${'opcoes' + (coluna ? ' coluna' : '')}><legend>${rotulo}</legend><div>${ops.map(([v, n, d]) => html`<button type="button" aria-pressed=${valor === v} onClick=${() => mudar(v)}>${n}${d && html`<small>${d}</small>`}</button>`)}</div></fieldset>`;
export const Vazio = ({ titulo, texto, children }) => html`<div class="vazio"><h3>${titulo}</h3><p>${texto}</p>${children}</div>`;

// ---------- Aviso rápido ----------

let poe;
export const aviso = (texto, desfazer) => poe?.({ texto, desfazer, k: Math.random() });
export function Avisos() {
  const [a, setA] = useState(null), r = useRef();
  poe = setA;
  // popover fica por cima das folhas abertas
  useEffect(() => { const p = r.current; if (p.matches(':popover-open')) p.hidePopover(); if (!a) return; p.showPopover(); const t = setTimeout(() => setA(null), a.desfazer ? 6000 : 3000); return () => clearTimeout(t); }, [a?.k]);
  return html`<div class="toast-area" popover="manual" role="status" ref=${r}>${a && html`<div class="toast" key=${a.k}><span>${a.texto}</span>${a.desfazer && html`<button onClick=${() => { a.desfazer(); setA(null); }}>Desfazer</button>`}</div>`}</div>`;
}

// ---------- Boneco ----------

const PX = 25.4 / 96, [BX, BY, BW, BH] = [44, 8, 273, 528];
/** Corpo desenhado, com cada músculo pintado por cima. cor(musculo) devolve a cor ou nada; toca(musculo) deixa o músculo clicável. */
export function Boneco({ vista = 'frente', cor, sel, toca, rotulo }) {
  const g = S.perfil?.sexo === 'F' ? 'f' : 'm', v = vista === 'frente' ? 'f' : 'b';
  return html`<svg class="boneco" viewBox=${`${BX} ${BY} ${BW} ${BH}`} role="img" aria-label=${rotulo}><image href=${`img/boneco-${g}${v}.webp`} width="361.16" height="541.87" />
    ${BONECO[g + v].map(([m, x, y, d], i) => { const c = cor(m); return html`<path key=${i} d=${d} transform=${x || y ? `translate(${x} ${y})` : null} fill=${c || '#fff'} class=${(c ? 'pint' : 'cru') + (sel === m ? ' sel' : '')} onClick=${toca && (() => toca(m))} />`; })}
    ${v === 'f' ? html`<path class="faixa-cab" d=${FAIXA_F[g]} />` : html`<path class="faixa-cab" d=${FAIXA_B[g]} />`}</svg>`;
}
const FAIXA_F = { m: 'M157 40Q181 47 205 40V49Q181 56 157 49Z', f: 'M157 52Q181 59 205 52V61Q181 68 157 61Z' };
const FAIXA_B = FAIXA_F;
/** Frente e costas lado a lado, em três tons de amarelo pelo número de séries. */
export const Corpo = ({ series, rotulo }) => { const cor = (m) => { const v = series[m] || 0; return v ? `var(--mapa${v < 4 ? 1 : v < 10 ? 2 : 3})` : null; }; return html`<div class="corpo" role="img" aria-label=${rotulo}><${Boneco} cor=${cor} /><${Boneco} vista="costas" cor=${cor} /></div>`; };

/** Parede pintada do alto de cada aba. */
export const Topo = ({ titulo, sub, children, cor = '', baixo, ir, abrirPerfil }) => html`<header class=${`muro ${cor}`}><div class="muro-linha"><div><h1>${titulo}</h1>${sub && html`<p>${sub}</p>`}</div><div class="muro-lado">${children}${ir && html`<button class="redondo" aria-label="Coach de IA" onClick=${() => ir('coach')}><${Ic} n="coach" t="24" f /></button>`}${abrirPerfil && html`<button class="redondo" aria-label="Perfil e metas" onClick=${abrirPerfil}><${Ic} n="perfil" t="22" f /></button>`}</div></div>${baixo}</header>`;

/** Anel pequeno de progresso; k de 0 a 1. */
export const Anel = ({ k, t = 34, children }) => html`<span class="anel" style=${`width:${t}px;height:${t}px`}><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" /><circle class="v" cx="18" cy="18" r="15.5" pathLength="100" stroke-dasharray=${`${Math.min(100, Math.max(0, k * 100))} 100`} /></svg>${children}</span>`;
export const Faisca = ({ v }) => { if (v.length < 2) return null; const a = Math.min(...v), b = Math.max(...v), y = (x) => 26 - ((x - a) / (b - a || 1)) * 22; return html`<svg class="faisca" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d=${v.map((x, i) => `${i ? 'L' : 'M'}${((i / (v.length - 1)) * 100).toFixed(1)} ${y(x).toFixed(1)}`).join('')} /></svg>`; };
export const Segmento = ({ rotulo, valor, mudar, ops }) => html`<div class="segmento" role="tablist" aria-label=${rotulo}>${ops.map(([k, n]) => html`<button key=${k} role="tab" aria-selected=${valor === k} onClick=${() => mudar(k)}>${n}</button>`)}</div>`;

// ---------- Gráficos ----------

function useLargura() {
  const r = useRef(), [w, setW] = useState(320);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(Math.max(240, e.contentRect.width))); o.observe(r.current); return () => o.disconnect(); }, []);
  return [r, w];
}
function passos(a, b, n = 3) {
  const bruto = (b - a) / n || 1, m = 10 ** Math.floor(Math.log10(bruto)), p = [1, 2, 2.5, 5, 10].map((k) => k * m).find((k) => k >= bruto);
  const out = []; for (let v = Math.ceil(a / p) * p; v <= b + 1e-9; v += p) out.push(Math.round(v * 1000) / 1000); return out;
}
/** Arrastar o dedo mostra o valor. pts: [{data, y, ponto?}] ; alvo: linha de meta. */
export function Linha({ titulo, pts, alvo, nomeAlvo, un, casas = 1, extra }) {
  const [r, w] = useLargura(), [sel, setSel] = useState(null);
  const H = 190, L = 40, R = 14, T = 12, B = 26, f = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: casas });
  const t0 = +deIso(pts[0].data), t1 = +deIso(pts[pts.length - 1].data) || t0 + 1;
  let ys = pts.flatMap((p) => [p.y, p.ponto ?? p.y]); const perto = alvo != null && Math.abs(alvo - pts[pts.length - 1].y) < Math.max(4, (Math.max(...ys) - Math.min(...ys)) * 1.5); if (perto) ys = ys.concat(alvo);
  let a = Math.min(...ys), b = Math.max(...ys); const folga = (b - a) * 0.12 || 1; a -= folga; b += folga;
  const X = (d) => (t1 === t0 ? (L + w - R) / 2 : L + ((+deIso(d) - t0) / (t1 - t0)) * (w - L - R)), Y = (v) => T + (1 - (v - a) / (b - a)) * (H - T - B);
  const toca = (e) => { const x = e.clientX - r.current.getBoundingClientRect().left; let m = 0; pts.forEach((p, i) => { if (Math.abs(X(p.data) - x) < Math.abs(X(pts[m].data) - x)) m = i; }); setSel(m); };
  const i = sel != null && sel < pts.length ? sel : pts.length - 1, p = pts[i];
  return html`<figure class="graf"><figcaption><b>${titulo}</b><span><strong>${f(p.y)} ${un}</strong> ${dataCurta(p.data)}${p.ponto != null && extra ? `, ${extra} ${f(p.ponto)}` : ''}</span></figcaption>
    <div ref=${r}><svg width=${w} height=${H} role="img" aria-label=${`${titulo}: de ${f(pts[0].y)} a ${f(pts[pts.length - 1].y)} ${un}`} onPointerMove=${toca} onPointerDown=${toca} onPointerLeave=${() => setSel(null)}>
      ${passos(a, b).map((v) => html`<g key=${v}><path class="grade" d="M${L} ${Y(v)}H${w - R}" /><text x=${L - 6} y=${Y(v) + 4} text-anchor="end">${f(v)}</text></g>`)}
      ${perto && html`<path class="alvo" d="M${L} ${Y(alvo)}H${w - R}" /><text x=${w - R} y=${Y(alvo) - 5} text-anchor="end">${nomeAlvo}</text>`}
      ${pts.map((q) => q.ponto != null && html`<circle class="cru" cx=${X(q.data)} cy=${Y(q.ponto)} r="2.5" />`)}
      <path class="serie" d=${pts.map((q, k) => `${k ? 'L' : 'M'}${X(q.data).toFixed(1)} ${Y(q.y).toFixed(1)}`).join('')} />
      ${sel != null && html`<path class="mira" d="M${X(p.data)} ${T}V${H - B}" />`}<circle class="pino" cx=${X(p.data)} cy=${Y(p.y)} r="5" />
      <text x=${L} y=${H - 6}>${dataCurta(pts[0].data)}</text>${t1 !== t0 && html`<text x=${w - R} y=${H - 6} text-anchor="end">${dataCurta(pts[pts.length - 1].data)}</text>`}
    </svg></div></figure>`;
}
/** dias: [{data, y}] em sequência; y nulo = sem registro. */
export function Colunas({ titulo, dias, alvo, nomeAlvo, un }) {
  const [r, w] = useLargura(), [sel, setSel] = useState(null);
  const H = 170, L = 44, R = 6, T = 14, B = 24, max = Math.max(alvo * 1.15, ...dias.map((d) => d.y || 0)), passo = (w - L - R) / dias.length, bw = Math.min(24, passo - 2);
  const Y = (v) => T + (1 - v / max) * (H - T - B), toca = (e) => setSel(Math.min(dias.length - 1, Math.max(0, Math.floor((e.clientX - r.current.getBoundingClientRect().left - L) / passo))));
  const com = dias.filter((d) => d.y), d = sel != null ? dias[sel] : null;
  return html`<figure class="graf"><figcaption><b>${titulo}</b><span>${d ? html`<strong>${d.y ? `${mil(d.y)} ${un}` : 'sem registro'}</strong> ${dataCurta(d.data)}` : html`<strong>${com.length ? mil(com.reduce((s, x) => s + x.y, 0) / com.length) : 0} ${un}</strong> média`}</span></figcaption>
    <div ref=${r}><svg width=${w} height=${H} role="img" aria-label=${titulo} onPointerMove=${toca} onPointerDown=${toca} onPointerLeave=${() => setSel(null)}>
      ${dias.map((q, i) => q.y > 0 && html`<path key=${q.data} class=${'col' + (sel === i ? ' sel' : '')} d=${`M${L + i * passo + (passo - bw) / 2} ${H - B}V${Y(q.y) + 4}q0 -4 4 -4h${bw - 8}q4 0 4 4V${H - B}z`} />`)}
      <path class="grade" d="M${L} ${H - B}H${w - R}" /><path class="alvo" d="M${L} ${Y(alvo)}H${w - R}" /><text x=${L - 6} y=${Y(alvo) + 4} text-anchor="end">${mil(alvo)}</text><text x=${L - 6} y=${H - B + 4} text-anchor="end">0</text>
      <text x=${L} y=${H - 6}>${dataCurta(dias[0].data)}</text><text x=${w - R} y=${H - 6} text-anchor="end">${dataCurta(dias[dias.length - 1].data)}</text>
    </svg></div><p class="nota">Linha tracejada: ${nomeAlvo}.</p></figure>`;
}
export const Macros = ({ t, m }) => html`<div class="macros">${[['Proteína', t.p, m.prot, 'p'], ['Carbo', t.c, m.carb, 'c'], ['Gordura', t.g, m.gord, 'g']].map(([n, v, x, c]) => html`<div key=${c} class=${'mac ' + c}><span>${n}</span><i><u style=${`width:${Math.min(100, (v / x) * 100 || 0)}%`} /></i><b>${mil(v)}<small>/${mil(x)} g</small></b></div>`)}</div>`;

// Cada folha tem 14 exercícios empilhados, com o começo do movimento à esquerda e o fim à direita.
export const Demo = ({ e, grande }) => (e.proprio ? html`<span class=${'demo sem' + (grande ? ' grande' : '')}><${Ic} n="treino" f /></span>`
  : html`<span class=${'demo' + (grande ? ' grande' : '')} role="img" aria-label=${`Movimento: ${e.nome}`} style=${`background-image:url(img/ex/${e.foto[0]}.webp);background-position-y:${(e.foto[1] / 13) * 100}%`} />`);

export async function reduzFoto(arq, lado = 1200) {
  const url = URL.createObjectURL(arq);
  try {
    const im = await new Promise((ok, er) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => er(new Error('Não consegui abrir esta foto.')); i.src = url; });
    const k = Math.min(1, lado / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
  } finally { URL.revokeObjectURL(url); }
}
/** Entrega um arquivo: folha de compartilhar no iPhone, download no resto. Devolve false se a pessoa desistiu. */
export async function entregar(nome, texto, tipo) {
  if (window.claude?.use) { const d = await window.claude.use('downloads'); if (!d) throw new Error('Baixar arquivo não está disponível aqui.'); await d.save({ filename: nome, data: new Blob([texto], { type: tipo }) }); return true; }
  const f = new File([texto], nome, { type: tipo });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; throw e; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}
export { isoDe };
