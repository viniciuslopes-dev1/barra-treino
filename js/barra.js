import { html } from '../vendor/preact-htm.js';

/** Símbolo da marca: o B é uma barra em pé com duas anilhas. */
export const Simbolo = ({ t = 40, rotulo }) => html`<svg class="simbolo" width=${t} height=${t} viewBox="0 0 100 100" role=${rotulo ? 'img' : null} aria-label=${rotulo} aria-hidden=${rotulo ? null : 'true'}><path class="s-barra" d="M18 2H33V98H18Z" /><path class="s-barra" d="M37 12H60A17.500 17.500 0 0 1 60 47H37Z" /><path class="s-peso" d="M37 51H65A18.500 18.500 0 0 1 65 88H37Z" /></svg>`;

/**
 * A barra carregada, vista de lado. Cada anilha é um valor de 0 a 1 e a altura mostra quanto pesa.
 * itens: [{ v, rot, tipo: 'tr' | '', hj, fut, aria, toque }]
 */
export const Barra = ({ itens, rotulo }) => html`<div class=${`barra n${itens.length}${itens.some((x) => x.v > 0) ? '' : ' vazia'}`} role="group" aria-label=${rotulo} style=${`--n:${itens.length}`}>${itens.map((x, i) => {
  const dentro = html`<span class="vao"><u class=${x.v > 0 ? x.tipo || '' : 'marca-vaga'} style=${`${x.v > 0 ? `height:${Math.round(18 + Math.min(1, x.v) * 82)}%;` : ''}--i:${i}`} /></span><span class="rotulo">${x.rot}</span>`, c = (x.hj ? 'hj' : '') + (x.fut ? ' fut' : '');
  return x.toque ? html`<button key=${i} class=${c} disabled=${x.fut} aria-label=${x.aria} onClick=${x.toque}>${dentro}</button>` : html`<div key=${i} class=${c} role="img" aria-label=${x.aria}>${dentro}</div>`;
})}</div>`;

/** Código de cores das anilhas de competição, uma cor por refeição. */
export const COR_REF = { 'Café': 'amarela', 'Almoço': 'vermelha', 'Lanche': 'verde', 'Jantar': 'azul', 'Ceia': 'branca' };

/** O dia de comida na barra: cada refeição é uma anilha, a presilha marca a meta. */
export const Carga = ({ partes, meta, rotulo }) => {
  const soma = partes.reduce((s, x) => s + x.v, 0), esc = Math.max(meta, soma) || 1;
  return html`<div class="carga" role="img" aria-label=${rotulo}><span class="anilhas">${partes.filter((x) => x.v > 0).map((x) => html`<i key=${x.nome} class=${x.cor} style=${`width:${(x.v / esc) * 100}%`} />`)}</span><b class="presilha" style=${`--k:${meta / esc}`} /></div>`;
};

/** "A: peito e tríceps" vira ['A', 'Peito e tríceps']. Sem letra no nome, usa a posição da ficha; fora das fichas (treino livre) não há letra. */
export const letraFicha = (nome, i = 0) => { const m = /^([A-Za-z])\s*[:.\-)]\s*(.+)$/.exec(nome); const r = m ? m[2] : nome; return [m ? m[1].toUpperCase() : i < 0 ? null : String.fromCharCode(65 + (i % 26)), (r[0] || '').toUpperCase() + r.slice(1)]; };
