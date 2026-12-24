import { html, useState, Boneco, Ic, Vazio, Segmento, Folha, n1, dataCurta } from '../ui.js';
import { S } from '../store.js';
import { mapaEx, ex } from '../dados.js';
import { NOMES } from '../insights.js';
import { NIVEIS, GERAL, niveis, nivel, proximaCarga } from '../niveis.js';
import { Placa } from '../placa.js';

const COSTAS = ['costas', 'posterior', 'gluteos', 'lombar', 'triceps', 'trapezio', 'panturrilha'];
const OUTROS = ['trapezio', 'lombar', 'antebraco', 'adutores'];
export const corNivel = (m) => (k) => (m[k] ? NIVEIS[nivel(m[k].nota ?? m[k])][1] : null);
const Barra = ({ nota }) => html`<i class="xp"><u style=${`width:${nota % 100}%;background:${NIVEIS[nivel(nota)][1]}`} /></i>`;

/** O boneco com cada músculo na cor do nível. */
export function Nivel({ ir }) {
  const exs = mapaEx(), r = niveis(S, exs), m = r.musculos, tem = Object.keys(m).length > 0;
  const lista = [...GERAL, ...OUTROS].sort((a, b) => (m[b]?.nota || 0) - (m[a]?.nota || 0)), [vista, setVista] = useState('frente'), [sel, setSel] = useState(null), [ajuda, setAjuda] = useState(false);
  const at = sel || (tem ? lista[0] : null), k = at && m[at], n = k && nivel(k.nota), sobe = k && proximaCarga(k, S, exs), g = nivel(r.geral), faltam = GERAL.filter((x) => !m[x]).length;
  const conhecidos = GERAL.filter((x) => m[x]), fraco = conhecidos.length > 1 && conhecidos.reduce((a, b) => (m[b].nota < m[a].nota ? b : a));
  const etiqueta = (x, t) => html`<button class="etiqueta" onClick=${() => { setSel(x); setVista(COSTAS.includes(x) ? 'costas' : 'frente'); }}><small>${t}</small><b>${NOMES[x]}</b><span style=${`--c:${NIVEIS[nivel(m[x].nota)][1]}`}>${NIVEIS[nivel(m[x].nota)][0]}</span></button>`;
  return html`<section class="palco"><div class="palco-lado"><div class="geral"><h2>${tem ? NIVEIS[g][0] : 'Sem nível'}</h2><p>${tem ? `Nível geral, ${r.geral} pontos` : 'Treine para pintar o boneco'}</p></div>${tem && html`${etiqueta(lista[0], 'Mais forte')}${fraco && fraco !== lista[0] && etiqueta(fraco, 'Puxe mais')}`}<button class="gira" onClick=${() => setVista(vista === 'frente' ? 'costas' : 'frente')}><${Ic} n="gira" t="20" />${vista === 'frente' ? 'Ver costas' : 'Ver frente'}</button></div>
      <div class="bonecos"><${Boneco} vista=${vista} cor=${corNivel(m)} sel=${at} toca=${setSel} rotulo=${`Boneco de ${vista} com a cor do nível de cada músculo`} /></div>
      <ol class="degraus" aria-label="Escala de níveis">${NIVEIS.map(([n, c], i) => html`<li key=${n} class=${tem && i === g ? 'aqui' : ''}><u style=${`background:${c};height:${34 + i * 8.25}%`} /><span>${n}</span></li>`)}</ol></section>
    <div class="miolo">
    ${at && html`<section class="cx musculo" aria-live="polite"><${Placa} n=${k ? n : null} t="56" /><div><h2>${NOMES[at]}</h2><p>${k ? html`<b>${NIVEIS[n][0]}</b>, ${k.nota} pontos` : 'Ainda sem nível'}</p></div>
      ${k ? html`<${Barra} nota=${k.nota} /><p class="nota">${k.direto ? 'Melhor marca' : 'Veio como músculo auxiliar'}: ${ex(k.ex).nome}, ${k.kg ? `${n1(k.kg)} kg x ` : ''}${k.reps}${k.kg ? '' : ' repetições'}, em ${dataCurta(k.data)}.${sobe ? html` <b>Faça ${n1(sobe)} kg x ${k.reps} para virar ${NIVEIS[n + 1][0]}.</b>` : n >= 8 ? ' Topo da tabela.' : k.direto ? '' : ' Um exercício direto pode subir a nota.'}</p>` : html`<p class="nota">Registre um exercício de ${NOMES[at].toLowerCase()} com carga para pintar este músculo.</p>`}</section>`}
    ${!tem && html`<section class="cx"><${Vazio} titulo="Seu boneco ainda está em branco" texto="Cada série com carga vira uma nota, comparada com o seu peso. O músculo ganha a cor do nível, de Frango a Lenda." /><button class="bt" onClick=${() => ir('treino')}>Ir para o treino</button></section>`}
    ${tem && html`<section class="lista ranking">${lista.filter((x) => m[x] || GERAL.includes(x)).map((x) => html`<button class="item" key=${x} aria-pressed=${at === x} onClick=${() => { setSel(x); setVista(COSTAS.includes(x) ? 'costas' : 'frente'); scrollTo({ top: 0, behavior: 'smooth' }); }}><${Placa} n=${m[x] ? nivel(m[x].nota) : null} t="36" /><span>${NOMES[x]}<small>${m[x] ? NIVEIS[nivel(m[x].nota)][0] : 'Sem nível'}</small></span>${m[x] && html`<${Barra} nota=${m[x].nota} /><b>${m[x].nota}</b>`}</button>`)}</section>`}
    ${tem && faltam > 0 && html`<p class="nota">O nível geral é a média de 10 músculos, e ${faltam === 1 ? '1 ainda está zerado' : `${faltam} ainda estão zerados`}.</p>`}
    <button class="link" onClick=${() => setAjuda(true)}><${Ic} n="info" t="20" />Como o nível é calculado</button></div>
    ${ajuda && html`<${Folha} titulo="Como o nível é calculado" fechar=${() => setAjuda(false)}><p>Cada série vira uma força estimada (o máximo que você faria uma vez), comparada com uma referência para seu peso e sexo. Vale a melhor marca. Músculo auxiliar recebe 80% da nota do exercício.</p>
      <ul class="escada">${NIVEIS.map(([nome,, de], i) => html`<li><${Placa} n=${i} t="34" /><b>${nome}</b><span>${i ? `${Math.round(de * 100)}% da referência` : 'primeira série com carga'}</span></li>`)}</ul>
      <p class="nota">As referências são aproximações de tabelas públicas de força, não um exame. Máquinas mudam de academia para academia, então compare mais com você mesmo.</p><//>`}`;
}
/** Músculos que subiram, para o resumo do treino. */
export const Subiu = ({ l, m }) => html`<div class="subiu">${l.map((k) => html`<p key=${k}><${Placa} n=${nivel(m[k].nota)} t="40" /><span>${NOMES[k]}<b>${NIVEIS[nivel(m[k].nota)][0]}</b></span></p>`)}</div>`;
