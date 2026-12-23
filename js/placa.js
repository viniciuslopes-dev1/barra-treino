import { html } from '../vendor/preact-htm.js';
import { NIVEIS } from './niveis.js';

/** Medalha do nível: uma anilha pintada na cor do nível. Prata em diante ganha aro, Diamante em diante ganha a estrela atrás. */
export function Placa({ n, t = 32 }) {
  if (n == null) return html`<svg class="placa" width=${t} height=${t} viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" stroke-width="2.500" stroke-dasharray="5 5" opacity=".45" /></svg>`;
  const c = NIVEIS[n][1], raios = n >= 6 ? 8 + (n - 6) * 4 : 0;
  const estrela = raios && Array.from({ length: raios * 2 }, (_, i) => { const a = (i * Math.PI) / raios, r = i % 2 ? 18 : 23.5; return `${(24 + r * Math.sin(a)).toFixed(1)} ${(24 - r * Math.cos(a)).toFixed(1)}`; }).join('L');
  return html`<svg class="placa" width=${t} height=${t} viewBox="0 0 48 48" aria-hidden="true">${estrela && html`<path d=${`M${estrela}Z`} fill="#FFC60A" stroke="#16181A" stroke-width="1.800" stroke-linejoin="round" />`}
    <circle cx="24" cy="24" r="17.500" fill=${c} stroke="#16181A" stroke-width="2.400" /><circle cx="24" cy="24" r="12" fill="none" stroke="#16181A" stroke-opacity=".35" stroke-width="1.600" />${n >= 3 && html`<circle cx="24" cy="24" r="14.700" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.600" />`}
    <path d="M13 17.500A12.500 12.500 0 0 1 21 12" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2.600" stroke-linecap="round" /><circle cx="24" cy="24" r="4.600" fill="#fff" stroke="#16181A" stroke-width="2.200" /></svg>`;
}
