import * as C from './calc.js';

const kg = (v) => `${C.n1(Math.round(v * 10) / 10)} kg`;
const MAIORES = ['peito', 'costas', 'ombros', 'quadriceps', 'posterior'];
export const NOMES = {
  peito: 'Peito', costas: 'Costas', ombros: 'Ombros', biceps: 'Bíceps', triceps: 'Tríceps', quadriceps: 'Quadríceps',
  posterior: 'Posterior de coxa', gluteos: 'Glúteos', panturrilha: 'Panturrilha', abdomen: 'Abdômen', trapezio: 'Trapézio',
  lombar: 'Lombar', antebraco: 'Antebraço', adutores: 'Adutores',
};

/** Lista de conclusões, da mais importante para a menos. Cada uma diz o que fazer. */
export function insights(S, exs, hoje) {
  const out = [], { perfil, metas, pesos, diario, treinos } = S;
  const add = (peso, tipo, titulo, texto, acao) => out.push({ peso, tipo, titulo, texto, acao });
  const p = C.pesoAtual(pesos), r = C.ritmo(pesos, hoje), ad = C.aderencia(diario, metas, hoje);

  if (p && r != null) {
    const pct = (-r / p) * 100;
    const perdendo = !perfil.metaPeso || p > perfil.metaPeso + 0.5;
    if (pct > 1.05) add(10, 'aviso', 'Está perdendo rápido demais', `São ${kg(-r)} por semana, ${C.n1(Math.round(pct * 10) / 10)}% do seu peso. Acima de 1% a chance de perder músculo aumenta. Some umas 200 kcal por dia, de preferência perto do treino.`);
    else if (perdendo && pct < 0.1) {
      add(9, 'aviso', 'O peso parou nas últimas 3 semanas', ad.registrados >= 10
        ? 'Com o diário em dia, dá para mexer em uma coisa só: tire 150 kcal por dia ou some 2 mil passos. Espere duas semanas antes de mudar de novo.'
        : `Só ${ad.registrados} dos últimos 14 dias têm diário completo. Antes de cortar comida, registre tudo por uma semana.`);
    } else if (perdendo) add(3, 'ok', 'Ritmo bom de perda', `${kg(-r)} por semana. Continue assim, sem cortar mais.`);
  } else {
    const n = C.listaPesos(pesos).filter((x) => x.data > C.somaDias(hoje, -21)).length;
    add(2, 'info', 'Ainda não dá para medir seu ritmo', `Tenho ${n} ${n === 1 ? 'pesagem' : 'pesagens'} nas últimas 3 semanas. Preciso de pelo menos 5, espalhadas por 10 dias. Pese ao acordar, depois do banheiro.`);
  }

  if (ad.registrados >= 4) {
    if (ad.prot < ad.registrados / 2) add(8, 'aviso', 'Proteína baixa na maioria dos dias', `Média de ${Math.round(ad.mediaProt)} g contra a meta de ${metas.prot} g. É ela que segura o músculo no déficit. Uma porção a mais de carne magra, ovo ou whey por dia resolve.`);
    const reg = C.diasRegistrados(diario, metas, C.somaDias(hoje, -28), C.somaDias(hoje, -1));
    const fds = reg.filter((d) => [0, 6].includes(C.deIso(d.data).getDay())), util = reg.filter((d) => ![0, 6].includes(C.deIso(d.data).getDay()));
    if (fds.length >= 3 && util.length >= 5) {
      const dif = C.media(fds.map((d) => d.kcal)) - C.media(util.map((d) => d.kcal));
      if (dif > 350) add(7, 'aviso', 'O fim de semana está comendo seu déficit', `Sábado e domingo ficam ${Math.round(dif / 10) * 10} kcal por dia acima da semana. Isso devolve ${Math.round((dif * 2) / 10) * 10} kcal do que você economizou.`);
    }
  }

  const real = C.gastoReal(pesos, diario, metas, hoje);
  if (real && metas.gasto && Math.abs(real - metas.gasto) > 200) {
    add(6, 'info', 'Seu gasto real é diferente do calculado', `Pelos seus dados você gasta perto de ${real} kcal por dia, e a fórmula dizia ${metas.gasto}. Você pode recalcular a meta com o número real no Perfil.`);
  }

  const recentes = treinos.filter((t) => t.data > C.somaDias(hoje, -42));
  const caindo = [...new Set(recentes.flatMap((t) => t.itens.map((i) => i.ex)))].map((ex) => {
    const h = C.historico(recentes, ex).filter((x) => x.melhor.kg > 0);
    if (h.length < 4) return null;
    const antes = C.media(h.slice(0, 2).map((x) => x.melhor.v)), agora = C.media(h.slice(-2).map((x) => x.melhor.v));
    return { ex, dif: (agora - antes) / antes };
  }).filter((x) => x && x.dif < -0.05).sort((a, b) => a.dif - b.dif);
  if (caindo.length) {
    const nomes = caindo.slice(0, 2).map((x) => exs[x.ex]?.nome).filter(Boolean).join(' e ');
    add(8, 'aviso', `Força caindo em ${nomes}`, `Queda de ${Math.round(-caindo[0].dif * 100)}% em 6 semanas. Confira sono e proteína, e veja se o déficit não está grande demais.`);
  }

  const ini = C.somaDias(hoje, -7);
  const semana = treinos.filter((t) => t.data > ini);
  if (semana.length >= 2) {
    const s = C.seriesPorMusculo(treinos, exs, C.somaDias(hoje, -6), hoje);
    const pouco = MAIORES.filter((m) => (s[m] || 0) < 6);
    if (pouco.length) add(5, 'info', `Pouco volume em ${pouco.map((m) => NOMES[m].toLowerCase()).join(', ')}`, 'Menos de 6 séries nos últimos 7 dias. Para manter músculo, mire perto de 10 por semana.');
  } else if (treinos.length && !semana.length) add(6, 'aviso', 'Uma semana sem treinar', 'Volte com a ficha mais curta e a mesma carga da última vez, com uma série a menos por exercício.');

  const pesadas = C.semanasPesadas(treinos, hoje);
  if (pesadas >= 6 && !C.emLeve(S.descarga, hoje)) add(caindo.length ? 9 : 4, 'info', `${pesadas} semanas pesadas seguidas`, 'No déficit o corpo recupera mais devagar. Uma semana com menos séries e 85% da carga tira o cansaço sem perder força.', 'leve');

  const dias = Array.from({ length: 7 }, (_, i) => diario[C.somaDias(hoje, -i)] || {});
  const sono = C.media(dias.map((d) => d.sono).filter(Boolean)), fome = C.media(dias.map((d) => d.fome).filter(Boolean));
  if (sono && sono < 6.5 && dias.filter((d) => d.sono).length >= 3) {
    add(6, 'aviso', 'Sono curto nesta semana', `Média de ${C.n1(Math.round(sono * 10) / 10)} h${fome >= 3.5 ? ', junto com fome alta. As duas coisas costumam andar juntas' : ''}. Meia hora a mais ajuda mais que cortar comida agora.`);
  }
  return out.sort((a, b) => b.peso - a.peso);
}
