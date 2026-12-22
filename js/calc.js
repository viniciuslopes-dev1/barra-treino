// Contas puras do app: nada aqui lê tela, rede ou armazenamento.

export const KCAL_POR_KG = 7700;
const DIA = 86400000;

export const isoDe = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const deIso = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export const somaDias = (iso, n) => { const d = deIso(iso); d.setDate(d.getDate() + n); return isoDe(d); };
export const difDias = (a, b) => Math.round((deIso(b) - deIso(a)) / DIA);
export const inicioSemana = (iso) => somaDias(iso, -((deIso(iso).getDay() + 6) % 7)); // segunda-feira
export const media = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);

// ---------- Gasto e metas ----------

export function basal({ sexo, idade, altura }, peso) {
  return 10 * peso + 6.25 * altura - 5 * idade + (sexo === 'F' ? -161 : 5); // Mifflin-St Jeor
}

export const pisoKcal = (sexo) => (sexo === 'F' ? 1200 : 1500);
export const imc = (peso, altura) => peso / (altura / 100) ** 2;

/** Meta diária. `gasto` permite usar o gasto real medido no lugar da fórmula. */
export function calculaMetas(perfil, peso, gasto) {
  const gastoDia = gasto || basal(perfil, peso) * perfil.atividade;
  const deficit = (perfil.ritmo / 100) * peso * KCAL_POR_KG / 7;
  const piso = pisoKcal(perfil.sexo);
  const alvo = gastoDia - deficit;
  const kcal = Math.round(Math.max(alvo, piso) / 10) * 10;
  // Acima de IMC 30, proteína e gordura usam o peso equivalente a IMC 30.
  const ref = Math.min(peso, 30 * (perfil.altura / 100) ** 2);
  const prot = Math.round(ref * 2);
  const gord = Math.round(Math.min(ref * 0.8, (kcal * 0.3) / 9));
  const carb = Math.max(0, Math.round((kcal - prot * 4 - gord * 9) / 4));
  return { kcal, prot, gord, carb, agua: Math.round((peso * 35) / 250) * 250, gasto: Math.round(gastoDia), noPiso: alvo < piso };
}

// ---------- Dieta ----------

export const MACROS = ['kcal', 'p', 'c', 'g'];
export function somaItens(itens = []) {
  const t = { kcal: 0, p: 0, c: 0, g: 0 };
  for (const i of itens) for (const m of MACROS) t[m] += Number(i[m]) || 0;
  return t;
}
export function porcao(alimento, gramas) {
  const f = gramas / 100;
  const r = (x) => Math.round(x * f * 10) / 10;
  return { kcal: Math.round(alimento.kcal * f), p: r(alimento.p), c: r(alimento.c), g: r(alimento.g) };
}

/** Um dia conta como registrado quando tem pelo menos metade da meta lançada. */
export function diasRegistrados(diario, metas, ini, fim) {
  const out = [];
  for (let d = ini; d <= fim; d = somaDias(d, 1)) {
    const t = somaItens(diario[d]?.itens);
    if (t.kcal > 0 && t.kcal >= metas.kcal * 0.5) out.push({ data: d, ...t });
  }
  return out;
}

export function aderencia(diario, metas, hoje, dias = 14) {
  const reg = diasRegistrados(diario, metas, somaDias(hoje, -dias), somaDias(hoje, -1));
  return {
    registrados: reg.length, dias,
    kcal: reg.filter((d) => Math.abs(d.kcal - metas.kcal) <= metas.kcal * 0.1).length,
    prot: reg.filter((d) => d.p >= metas.prot * 0.9).length,
    mediaKcal: media(reg.map((d) => d.kcal)), mediaProt: media(reg.map((d) => d.p)),
  };
}

export function sequencia(diario, hoje) {
  const tem = (d) => (diario[d]?.itens?.length || 0) > 0;
  let d = tem(hoje) ? hoje : somaDias(hoje, -1), n = 0;
  while (tem(d)) { n++; d = somaDias(d, -1); }
  return n;
}

// ---------- Corpo ----------

export const listaPesos = (pesos) => Object.entries(pesos).map(([data, kg]) => ({ data, kg })).sort((a, b) => (a.data < b.data ? -1 : 1));

/** Média exponencial que respeita dias sem pesagem (constante de ~7 dias). */
export function tendencia(pesos) {
  let t = null, ant = null;
  return listaPesos(pesos).map(({ data, kg }) => {
    t = t == null ? kg : t + (1 - Math.exp(-difDias(ant, data) / 7)) * (kg - t);
    ant = data;
    return { data, kg, t };
  });
}
export const pesoAtual = (pesos) => { const t = tendencia(pesos); return t.length ? t[t.length - 1].t : null; };
export const ultimoPeso = (pesos) => { const t = listaPesos(pesos); return t.length ? t[t.length - 1].kg : null; };

function inclinacao(pts) {
  const mx = media(pts.map((p) => p.x)), my = media(pts.map((p) => p.y));
  const den = pts.reduce((s, p) => s + (p.x - mx) ** 2, 0);
  return den ? pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / den : 0;
}

/** kg por semana (negativo = perdendo). null enquanto não há dados que sustentem a conta. */
export function ritmo(pesos, hoje, dias = 21) {
  const ini = somaDias(hoje, -dias);
  const pts = listaPesos(pesos).filter((p) => p.data > ini && p.data <= hoje).map((p) => ({ x: difDias(ini, p.data), y: p.kg }));
  if (pts.length < 5 || pts[pts.length - 1].x - pts[0].x < 10) return null;
  return inclinacao(pts) * 7;
}

/** Gasto real: o que entrou menos o que o peso mostra que faltou. */
export function gastoReal(pesos, diario, metas, hoje, dias = 28) {
  const reg = diasRegistrados(diario, metas, somaDias(hoje, -dias), somaDias(hoje, -1));
  const r = ritmo(pesos, hoje, dias);
  if (r == null || reg.length < 10) return null;
  return Math.round((media(reg.map((d) => d.kcal)) - (r / 7) * KCAL_POR_KG) / 10) * 10;
}

export function previsao(pesos, metaPeso, hoje) {
  const r = ritmo(pesos, hoje), p = pesoAtual(pesos);
  if (r == null || !metaPeso || p == null) return null;
  if (p <= metaPeso) return { chegou: true };
  if (r > -0.1) return null;
  const semanas = (p - metaPeso) / -r;
  return semanas > 156 ? null : { semanas, data: somaDias(hoje, Math.round(semanas * 7)) };
}

/** Gordura pelo método da Marinha dos EUA (medidas em cm). */
export function gorduraFita({ sexo, altura }, { cintura, pescoco, quadril }) {
  if (!cintura || !pescoco || cintura <= pescoco || (sexo === 'F' && !quadril)) return null;
  const L = Math.log10;
  const v = sexo === 'F'
    ? 495 / (1.29579 - 0.35004 * L(cintura + quadril - pescoco) + 0.221 * L(altura)) - 450
    : 495 / (1.0324 - 0.19077 * L(cintura - pescoco) + 0.15456 * L(altura)) - 450;
  return v > 2 && v < 65 ? Math.round(v * 10) / 10 : null;
}

// ---------- Treino ----------

export const feitas = (item) => item.sets.filter((s) => s.ok && s.reps > 0);
export const forca1rm = (kg, reps) => (reps === 1 ? kg : kg * (1 + Math.min(reps, 15) / 30)); // Epley

/** Melhor marca: 1RM estimado com carga, ou mais repetições quando é só peso do corpo. */
export function melhorSet(sets) {
  let m = null;
  for (const s of sets) {
    const v = s.kg > 0 ? forca1rm(s.kg, s.reps) : s.reps / 1000;
    if (!m || v > m.v) m = { ...s, v };
  }
  return m;
}

export function historico(treinos, ex) {
  const out = [];
  for (const t of treinos) for (const i of t.itens) {
    if (i.ex !== ex) continue;
    const sets = feitas(i);
    if (sets.length) out.push({ data: t.data, sets, melhor: melhorSet(sets), volume: sets.reduce((s, x) => s + x.kg * x.reps, 0) });
  }
  return out.sort((a, b) => (a.data < b.data ? -1 : 1));
}

/** Progressão dupla: enche a faixa de repetições, depois sobe a carga. */
export function sugestao(item, hist) {
  const u = hist[hist.length - 1];
  if (!u) return null;
  const kg = Math.max(...u.sets.map((s) => s.kg));
  const noTopo = u.sets.filter((s) => s.kg === kg);
  const menor = Math.min(...noTopo.map((s) => s.reps));
  if (noTopo.length >= item.series && menor >= item.max) {
    return kg > 0
      ? { kg: kg + (item.inc || 2.5), reps: item.min, sobe: true, texto: `Bateu ${item.max} em todas. Sobe para ${n1(kg + (item.inc || 2.5))} kg` }
      : { kg: 0, reps: item.max + 1, sobe: true, texto: `Bateu ${item.max} em todas. Busque ${item.max + 1} ou use carga` };
  }
  const ant = hist[hist.length - 2];
  if (kg > 0 && menor < item.min && ant && Math.min(...ant.sets.filter((s) => s.kg === Math.max(...ant.sets.map((x) => x.kg))).map((s) => s.reps)) < item.min) {
    const menos = Math.round((kg * 0.95) / 1.25) * 1.25;
    return { kg: menos, reps: item.min, texto: `Duas vezes abaixo de ${item.min}. Baixe para ${n1(menos)} kg e reconstrua` };
  }
  const alvo = Math.min(menor + 1, item.max);
  return { kg, reps: alvo, texto: kg > 0 ? `Mantém ${n1(kg)} kg e busca ${alvo} em todas` : `Busca ${alvo} em todas` };
}
export const n1 = (v) => (Math.round(v * 100) / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

export function seriesPorMusculo(treinos, exs, ini, fim) {
  const m = {};
  for (const t of treinos) {
    if (t.data < ini || t.data > fim) continue;
    for (const i of t.itens) {
      const e = exs[i.ex], n = feitas(i).length;
      if (!e || !n) continue;
      m[e.musculo] = (m[e.musculo] || 0) + n;
      for (const s of e.sec || []) m[s] = (m[s] || 0) + n * 0.5;
    }
  }
  return m;
}
export const volumeTreino = (t) => t.itens.reduce((s, i) => s + feitas(i).reduce((a, x) => a + x.kg * x.reps, 0), 0);

export const ANILHAS = [25, 20, 15, 10, 5, 2.5, 1.25];
export function anilhas(total, barra) {
  let resto = (total - barra) / 2;
  if (resto < 0) return { lado: [], sobra: 0, abaixo: true };
  const lado = [];
  for (const a of ANILHAS) while (resto >= a - 1e-9) { lado.push(a); resto -= a; }
  return { lado, sobra: Math.round(resto * 200) / 100 };
}

/** Próxima ficha na ordem: a que vem depois da última feita. */
export function proximaRotina(rotinas, treinos) {
  if (!rotinas.length) return null;
  const ult = [...treinos].sort((a, b) => b.inicio - a.inicio).find((t) => rotinas.some((r) => r.id === t.rotina));
  if (!ult) return rotinas[0];
  return rotinas[(rotinas.findIndex((r) => r.id === ult.rotina) + 1) % rotinas.length];
}
