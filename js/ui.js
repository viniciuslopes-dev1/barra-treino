import { html, useState, useEffect, useRef } from '../vendor/preact-htm.js';
import { deIso, isoDe, n1 } from './calc.js';
export { html, useState, useEffect, useRef };
export { n1 };

const TRACOS = {
  hoje: 'M3 12h3m12 0h3M6 7v10M9 5v14M15 5v14M18 7v10M9 12h6',
  treino: 'M9 4h6v3H9zM7 5H5v16h14V5h-2M9 12h6M9 16h4',
  dieta: 'M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 3c-2 1-3 4-3 7s1 3 3 3v8',
  evolucao: 'M4 19h16M5 15l4-5 4 3 6-8',
  coach: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
  mais: 'M12 5v14M5 12h14', menos: 'M5 12h14', x: 'M6 6l12 12M18 6L6 18', ok: 'M5 12.5l4.5 4.5L19 7',
  perfil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6', busca: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L21 21',
  camera: 'M4 7h4l2-3h4l2 3h4v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', esq: 'M15 5l-7 7 7 7', dir: 'M9 5l7 7-7 7', cima: 'M6 15l6-6 6 6', baixo: 'M6 9l6 6 6-6',
  enviar: 'M12 20V5M5 11l7-7 7 7', lixo: 'M5 7h14M10 7V4h4v3M7 7l1 14h8l1-14', editar: 'M4 20h4L19 9l-4-4L4 16z', parar: 'M7 7h10v10H7z',
};
export const Ic = ({ n, t = 22 }) => html`<svg class="ic" width=${t} height=${t} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${TRACOS[n]} /></svg>`;

export const dataCurta = (iso) => deIso(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '').replace(' de ', ' ');
export const dataLonga = (iso) => { const t = deIso(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1); };
export const mil = (v) => Math.round(v).toLocaleString('pt-BR', { useGrouping: 'always' });
export const lerNum = (s) => { const v = parseFloat(String(s).replace(',', '.')); return Number.isFinite(v) ? v : null; };
export const relogio = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;

// ---------- Folha que sobe do rodapé ----------

export function Folha({ titulo, fechar, children, rodape }) {
  const r = useRef();
  useEffect(() => { const d = r.current; if (!d.open) d.showModal(); return () => d.open && d.close(); }, []);
  return html`<dialog ref=${r} class="folha" aria-label=${titulo} onCancel=${(e) => { if (e.target !== r.current) return; e.preventDefault(); fechar(); }} onClick=${(e) => e.target === r.current && fechar()}>
    <div class="folha-in">
      <header><h2>${titulo}</h2><button class="redondo" aria-label="Fechar" onClick=${fechar}><${Ic} n="x" /></button></header>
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

// ---------- A barra: cada refeição é uma anilha ----------

export const COR_REF = { 'Café': 'amarela', 'Almoço': 'vermelha', 'Lanche': 'branca', 'Jantar': 'verde', 'Ceia': 'preta' };
/** partes: [{nome, v, cor}] ; meta: valor que enche a barra. */
export function Barra({ partes, meta, rotulo }) {
  const W = 340, x0 = 44, util = 262, total = partes.reduce((s, p) => s + p.v, 0);
  const esc = util / Math.max(meta, total), fimMeta = x0 + meta * esc;
  let x = x0;
  const alt = (v) => 54 + Math.min(1, v / (meta * 0.4)) * 58;
  return html`<svg class="barra" viewBox="0 0 ${W} 124" role="img" aria-label=${rotulo}>
    <rect class="aco" x="-20" y="57" width="52" height="10" /><rect class="aco" x="30" y="44" width="12" height="36" rx="2" />
    <rect class="aco manga" x="42" y="53" width=${util + 8} height="18" rx="3" />
    ${partes.filter((p) => p.v > 0).map((p) => { const w = Math.max(5, p.v * esc), h = alt(p.v), xi = x; x += w; return html`<g key=${p.nome} class=${'anilha ' + p.cor}><rect x=${xi + 0.75} y=${62 - h / 2} width=${w - 1.5} height=${h} rx="4" /><rect class="friso" x=${xi + 0.75} y=${62 - h / 2 + 7} width=${w - 1.5} height="2" /><rect class="friso" x=${xi + 0.75} y=${62 + h / 2 - 9} width=${w - 1.5} height="2" /></g>`; })}
    ${total > meta && html`<path class="limite" d="M${fimMeta} 0V124" />`}
  </svg>`;
}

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
export const Medidor = ({ nome, v, meta, un = 'g' }) => html`<div class="medidor"><span>${nome}</span><b>${mil(v)}<small> / ${mil(meta)} ${un}</small></b><i><u style=${`width:${Math.min(100, (v / meta) * 100 || 0)}%`} /></i></div>`;

// Cada folha tem 14 exercícios empilhados, com o começo do movimento à esquerda e o fim à direita.
export const Demo = ({ e, grande }) => (e.proprio ? html`<span class=${'demo sem' + (grande ? ' grande' : '')}><${Ic} n="hoje" /></span>`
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
export { isoDe };
