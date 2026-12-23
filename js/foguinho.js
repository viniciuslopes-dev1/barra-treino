import { html } from '../vendor/preact-htm.js';

/** Cores de jogador: [chama, miolo, faixa]. A primeira é a cor da casa. */
export const CORES = [['#F0381F', '#FFC60A', '#FFFFFF'], ['#1F6FEB', '#9BE7FF', '#FFC60A'], ['#12924B', '#D3F55A', '#FFFFFF'], ['#7A34E0', '#FFB0F2', '#FFC60A'], ['#E3327F', '#FFD3E2', '#16181A'], ['#30363B', '#FF8A1F', '#E5261F']];
export const NOME_COR = ['Vermelho', 'Azul', 'Verde', 'Roxo', 'Rosa', 'Carvão'];
const FORA = 'M51 3C55 22 79 34 85 58 93 89 75 113 50 113 25 113 8 91 16 62 19 51 26 46 28 33 36 37 40 43 41 51 49 41 53 22 51 3Z';
const DENTRO = 'M51 57C57 67 71 72 71 89 71 102 61 109 50 109 39 109 29 102 29 89 29 80 37 76 39 69 43 71 46 73 47 76 50 70 52 64 51 57Z';

/**
 * O Foguinho, mascote do app. forca: 0 apagado, 1 aceso, 2 com faixa, 3 levantando a barra.
 * cor: índice de CORES ou null para a cor da casa.
 */
export function Foguinho({ forca = 1, cor = 0, t = 64, vira, rotulo, adesivo }) {
  const morto = !Number(forca), [a, b, f] = morto ? ['#8B949D', '#C3CAD0', '#fff'] : CORES[cor] || CORES[0], ergue = forca >= 3;
  return html`<svg class=${`foguinho f${forca}`} width=${t} height=${t} viewBox=${ergue ? '-26 -22 152 140' : '-4 -4 108 122'} role=${rotulo ? 'img' : null} aria-label=${rotulo} aria-hidden=${rotulo ? null : 'true'}><g transform=${vira ? 'translate(100 0) scale(-1 1)' : null}>
    ${ergue && html`<g><path d="M18 74C2 60 0 34 8 0M83 74C99 60 101 34 92 0" fill="none" stroke="#16181A" stroke-width="15" stroke-linecap="round" /><path d="M18 74C2 60 0 34 8 0M83 74C99 60 101 34 92 0" fill="none" stroke=${a} stroke-width="8" stroke-linecap="round" /><path d="M-20-6H120" stroke="#16181A" stroke-width="7" stroke-linecap="round" /><g stroke="#16181A" stroke-width="3"><rect x="-19" y="-19" width="10" height="26" rx="3" fill="#FFC60A" /><rect x="-8" y="-15" width="7" height="18" rx="2.5" fill="#fff" /><rect x="109" y="-19" width="10" height="26" rx="3" fill="#FFC60A" /><rect x="101" y="-15" width="7" height="18" rx="2.5" fill="#fff" /></g></g>`}
    <g class="corpo-fogo">${adesivo && html`<path d=${FORA} fill="#fff" stroke="#fff" stroke-width="13" stroke-linejoin="round" />`}<path d=${FORA} fill=${a} stroke="#16181A" stroke-width="5" stroke-linejoin="round" /><path d=${DENTRO} fill=${b} />
    ${forca >= 2 && html`<path d="M42 56H60V66H42Z" fill=${a} /><g stroke="#16181A" stroke-width="3" stroke-linejoin="round"><path d="M83 62 98 55 95 66 101 74 85 70Z" fill=${f} /><path d="M17 59Q50 69 84 57L86.500 68Q50 81 14 70Z" fill=${f} /></g>`}
    ${morto ? html`<path d="M36 86q5 4 10 0M56 86q5 4 10 0" fill="none" stroke="#16181A" stroke-width="3.500" stroke-linecap="round" /><path d="M46 99q5-4 10 0" fill="none" stroke="#16181A" stroke-width="3" stroke-linecap="round" />`
    : html`<ellipse cx="41" cy="86" rx="4.600" ry="6" fill="#16181A" /><ellipse cx="61" cy="86" rx="4.600" ry="6" fill="#16181A" /><circle cx="42.600" cy="83.500" r="1.700" fill="#fff" /><circle cx="62.600" cy="83.500" r="1.700" fill="#fff" /><path d=${forca >= 2 ? 'M42 97Q51 107 60 97Z' : 'M44 97Q51 103 58 97'} fill=${forca >= 2 ? '#16181A' : 'none'} stroke="#16181A" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" />${forca >= 2 && html`<path d="M34 77 45 80M68 77 57 80" stroke="#16181A" stroke-width="3" stroke-linecap="round" />`}`}</g>
  </g></svg>`;
}
