// Pontos do dia e foguinho. O placar premia hábito, nunca peso perdido nem comer menos: quem fica muito abaixo da meta não pontua em calorias.
import { somaItens, somaDias, difDias, inicioSemana, contaSeries } from './calc.js';

export const REGRAS = [
  ['treino', 40, 'Treinar', 'Pelo menos 3 séries. Vale até 5 dias por semana.'],
  ['diario', 20, 'Registrar a comida', 'Pelo menos metade da sua meta lançada.'],
  ['kcal', 10, 'Fechar na meta de calorias', 'Até 10% para mais ou para menos.'],
  ['prot', 10, 'Bater a proteína', 'A partir de 90% da meta.'],
  ['agua', 10, 'Bater a água', 'A meta de água do dia.'],
  ['mov', 10, 'Se mexer', '6 mil passos ou 20 minutos de cardio.'],
];
export const ATIVO = 30, MAX_ESCUDOS = 2, SEMANA_ESCUDO = 7, MAX_TREINOS = 5;

const treinosPorDia = (treinos) => new Set(treinos.filter((t) => t.itens.reduce((s, i) => s + contaSeries(i), 0) >= 3).map((t) => t.data));

/** {total, treinou, feito: {treino: 40, ...}} */
export function pontosDoDia(S, d, dias = treinosPorDia(S.treinos)) {
  const x = S.diario[d] || {}, m = S.metas, feito = {}, treinou = dias.has(d);
  let antes = 0;
  for (let i = inicioSemana(d); i < d; i = somaDias(i, 1)) if (dias.has(i)) antes++;
  if (treinou && antes < MAX_TREINOS) feito.treino = 40;
  if (m) {
    const t = somaItens(x.itens);
    if (t.kcal > 0 && t.kcal >= m.kcal * 0.5) {
      feito.diario = 20;
      if (Math.abs(t.kcal - m.kcal) <= m.kcal * 0.1) feito.kcal = 10;
      if (t.p >= m.prot * 0.9) feito.prot = 10;
    }
    if (m.agua && x.agua >= m.agua) feito.agua = 10;
  }
  if (x.passos >= 6000 || x.cardio >= 20) feito.mov = 10;
  return { total: Object.values(feito).reduce((a, b) => a + b, 0), treinou, feito };
}

/** Dias seguidos com 30 pontos ou mais. A cada 7 dias ganha um escudo (até 2), que segura um dia perdido. */
export function foguinho(S, hoje) {
  const dias = treinosPorDia(S.treinos), todos = [...dias, ...Object.keys(S.diario)].filter((d) => d <= hoje).sort();
  const r = { n: 0, escudos: 0, recorde: 0, ate: null, hojeOk: false, mapa: {} };
  if (!todos.length) return r;
  let rumo = 0;
  for (let d = todos[0]; d <= hoje; d = somaDias(d, 1)) {
    const ok = pontosDoDia(S, d, dias).total >= ATIVO;
    if (ok) {
      r.n++; r.ate = d; r.mapa[d] = 'fogo'; r.recorde = Math.max(r.recorde, r.n);
      if (++rumo === SEMANA_ESCUDO) { rumo = 0; r.escudos = Math.min(MAX_ESCUDOS, r.escudos + 1); }
    } else if (d < hoje) { // hoje ainda dá tempo
      if (r.n && r.escudos) { r.escudos--; r.ate = d; r.mapa[d] = 'escudo'; } else { r.n = 0; r.escudos = 0; rumo = 0; }
    }
    if (d === hoje) r.hojeOk = ok;
  }
  return r;
}
/** O foguinho de outra pessoa vem salvo. Se ela sumiu além dos escudos, já apagou. */
export const vivo = (p, hoje) => (p.foguinho_ate && difDias(p.foguinho_ate, hoje) <= 1 + (p.escudos || 0) ? p.foguinho : 0);
/** Tamanho da chama: 0 apagado, 1 aceso, 2 forte (7 dias), 3 enorme (30 dias). */
export const chama = (n) => (n >= 30 ? 3 : n >= 7 ? 2 : n > 0 ? 1 : 0);
