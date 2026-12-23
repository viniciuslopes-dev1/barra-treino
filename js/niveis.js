// Nível de força por músculo. Cada exercício vira uma nota de 0 a 999 pela força estimada (1RM) em relação ao peso do corpo.
// As referências são aproximações de tabelas públicas de força (nível intermediário, homem de 80 kg). Servem para comparar e motivar.
import { forca1rm, pesoAtual } from './calc.js';

export const NIVEIS = [
  ['Frango', '#E9C98F', 0], ['Ferro', '#7F8B99', 0.35], ['Bronze', '#C4702F', 0.5], ['Prata', '#A9B8C9', 0.7], ['Ouro', '#FFBE0A', 0.9],
  ['Platina', '#2FC4AE', 1.1], ['Diamante', '#3E9BFF', 1.3], ['Monstro', '#9A4BFF', 1.5], ['Lenda', '#FF3B2F', 1.75],
];
export const nivel = (nota) => Math.min(8, Math.floor(nota / 100));
/** Quem conta para o nível geral. */
export const GERAL = ['peito', 'costas', 'ombros', 'biceps', 'triceps', 'abdomen', 'quadriceps', 'posterior', 'gluteos', 'panturrilha'];

// Força de referência em múltiplos do peso do corpo. Halteres: carga de um halter. Polia e máquina: carga da pilha.
const REF = {
  'Barbell_Bench_Press_-_Medium_Grip': 1.2, Dumbbell_Bench_Press: 0.48, Smith_Machine_Bench_Press: 1.2, Machine_Bench_Press: 1.2, 'Barbell_Incline_Bench_Press_-_Medium_Grip': 1, Incline_Dumbbell_Press: 0.43, Smith_Machine_Incline_Bench_Press: 1.05, Leverage_Incline_Chest_Press: 1.05, Decline_Barbell_Bench_Press: 1.25, Decline_Dumbbell_Bench_Press: 0.5,
  Dumbbell_Flyes: 0.28, Incline_Dumbbell_Flyes: 0.26, Butterfly: 1, Cable_Crossover: 0.4, Low_Cable_Crossover: 0.33, Flat_Bench_Cable_Flyes: 0.33, 'Straight-Arm_Dumbbell_Pullover': 0.45,
  'Wide-Grip_Lat_Pulldown': 1, 'Close-Grip_Front_Lat_Pulldown': 1.02, 'V-Bar_Pulldown': 1.02, Underhand_Cable_Pulldowns: 1, One_Arm_Lat_Pulldown: 0.5, 'Straight-Arm_Pulldown': 0.45, 'Rope_Straight-Arm_Pulldown': 0.42,
  Bent_Over_Barbell_Row: 1.05, 'Reverse_Grip_Bent-Over_Rows': 1.05, 'One-Arm_Dumbbell_Row': 0.52, Seated_Cable_Rows: 1.05, 'Seated_One-arm_Cable_Pulley_Rows': 0.52, 'T-Bar_Row_with_Handle': 1, 'Lying_T-Bar_Row': 0.95, Leverage_Iso_Row: 1.05, Leverage_High_Row: 1.05, Dumbbell_Incline_Row: 0.42, Smith_Machine_Bent_Over_Row: 1.05,
  Seated_Barbell_Military_Press: 0.78, Standing_Military_Press: 0.75, Dumbbell_Shoulder_Press: 0.34, Arnold_Dumbbell_Press: 0.3, Machine_Shoulder_Military_Press: 0.85, Smith_Machine_Overhead_Shoulder_Press: 0.82, Side_Lateral_Raise: 0.18, Seated_Side_Lateral_Raise: 0.16, Cable_Seated_Lateral_Raise: 0.16, Front_Dumbbell_Raise: 0.19, Front_Cable_Raise: 0.28, Front_Plate_Raise: 0.28,
  Reverse_Machine_Flyes: 0.7, Reverse_Flyes: 0.17, Cable_Rear_Delt_Fly: 0.2, Face_Pull: 0.48, Upright_Barbell_Row: 0.68, Upright_Cable_Row: 0.68, Barbell_Shrug: 1.6, Dumbbell_Shrug: 0.6,
  Barbell_Curl: 0.55, 'EZ-Bar_Curl': 0.53, Dumbbell_Bicep_Curl: 0.25, Dumbbell_Alternate_Bicep_Curl: 0.26, Hammer_Curls: 0.28, 'Cable_Hammer_Curls_-_Rope_Attachment': 0.5, Incline_Dumbbell_Curl: 0.22, Preacher_Curl: 0.48, Machine_Preacher_Curls: 0.55, Cable_Preacher_Curl: 0.5, Concentration_Curls: 0.23, Standing_Biceps_Cable_Curl: 0.55, Spider_Curl: 0.42, Reverse_Barbell_Curl: 0.42, 'Palms-Up_Barbell_Wrist_Curl_Over_A_Bench': 0.48,
  Triceps_Pushdown: 0.65, 'Triceps_Pushdown_-_Rope_Attachment': 0.55, 'Triceps_Pushdown_-_V-Bar_Attachment': 0.68, Reverse_Grip_Triceps_Pushdown: 0.5, Cable_One_Arm_Tricep_Extension: 0.25, Triceps_Overhead_Extension_with_Rope: 0.52, Standing_Dumbbell_Triceps_Extension: 0.38, 'EZ-Bar_Skullcrusher': 0.52, Lying_Dumbbell_Tricep_Extension: 0.21, 'Close-Grip_Barbell_Bench_Press': 1.05, Tricep_Dumbbell_Kickback: 0.17, Machine_Triceps_Extension: 0.75,
  Barbell_Squat: 1.55, Front_Barbell_Squat: 1.25, Smith_Machine_Squat: 1.6, Hack_Squat: 1.9, Dumbbell_Squat: 0.45, Plie_Dumbbell_Squat: 0.6, Leg_Press: 2.8, Leg_Extensions: 1.15, 'Single-Leg_Leg_Extension': 0.58, Split_Squat_with_Dumbbells: 0.36, Dumbbell_Lunges: 0.34, Barbell_Walking_Lunge: 0.95, Dumbbell_Step_Ups: 0.32,
  Lying_Leg_Curls: 0.8, Seated_Leg_Curl: 0.9, Standing_Leg_Curl: 0.42, Romanian_Deadlift: 1.45, 'Stiff-Legged_Barbell_Deadlift': 1.4, 'Stiff-Legged_Dumbbell_Deadlift': 0.52, Good_Morning: 0.85, Sumo_Deadlift: 1.95, Barbell_Deadlift: 1.9,
  Barbell_Hip_Thrust: 1.8, 'One-Legged_Cable_Kickback': 0.35, Pull_Through: 0.9, Thigh_Abductor: 1.2, Thigh_Adductor: 1.15, Standing_Calf_Raises: 1.8, Seated_Calf_Raise: 1.05, Calf_Press_On_The_Leg_Press_Machine: 2.6, Smith_Machine_Calf_Raise: 1.6, Cable_Crunch: 0.85, Ab_Crunch_Machine: 0.85,
};
// Peso do corpo: [fração do corpo que se levanta, referência].
const CORPO = { Pushups: [0.64, 0.92], 'Dips_-_Chest_Version': [1, 1.4], 'Dips_-_Triceps_Version': [1, 1.4], Bench_Dips: [0.6, 0.92], Pullups: [1, 1.3], 'Chin-Up': [1, 1.33], Weighted_Pull_Ups: [1, 1.3], Inverted_Row: [0.6, 0.85], Hyperextensions_Back_Extensions: [0.5, 0.75] };
// Só repetições: quantas valem o nível de referência.
const REPS = { Crunches: 40, Decline_Crunch: 30, Reverse_Crunch: 28, Hanging_Leg_Raise: 15, 'Knee_Hip_Raise_On_Parallel_Bars': 20, Ab_Roller: 18, Russian_Twist: 45 };
const PERNA = new Set(['quadriceps', 'posterior', 'gluteos', 'adutores', 'panturrilha', 'lombar']);

export const temNivel = (ex) => ex in REF || ex in CORPO || ex in REPS;

/** Razão entre a força da pessoa e a referência vira nota contínua: 100 pontos por nível. */
export function notaDaRazao(k) {
  let i = NIVEIS.length - 1;
  while (i > 0 && k < NIVEIS[i][2]) i--;
  const ini = NIVEIS[i][2], fim = NIVEIS[i + 1]?.[2] ?? 2.1;
  return Math.max(1, Math.min(999, Math.round(i * 100 + Math.min(0.99, (k - ini) / (fim - ini)) * 100)));
}
export function notaDaSerie(e, s, peso, sexo) {
  if (!(s.reps > 0) || !(peso > 0)) return 0;
  const f = sexo === 'F' ? (PERNA.has(e.musculo) ? 0.76 : 0.6) : 1, reps = s.reps + (s.rir > 0 ? Math.min(4, s.rir) : 0);
  // Quem pesa mais levanta mais, mas não na mesma proporção: a escala usa peso^0,67.
  const base = 80 * (peso / 80) ** 0.67 * f, c = CORPO[e.id];
  if (REPS[e.id]) return notaDaRazao(reps / (REPS[e.id] * (sexo === 'F' ? 0.8 : 1)));
  if (c) return notaDaRazao(forca1rm(peso * c[0] + (s.kg || 0), reps) / (base * c[1]));
  return REF[e.id] && s.kg > 0 ? notaDaRazao(forca1rm(s.kg, reps) / (base * REF[e.id])) : 0;
}

/** {musculos: {peito: {nota, ex, kg, reps, data, direto}}, geral}. Músculo auxiliar recebe 80% da nota do exercício. */
export function niveis(S, exs) {
  const m = {}, peso = pesoAtual(S.pesos);
  if (S.perfil && peso) for (const t of S.treinos) for (const i of t.itens) {
    const e = exs[i.ex];
    if (!e || !temNivel(i.ex)) continue;
    for (const s of i.sets) {
      if (!s.ok || s.t === 'A' || s.t === 'D') continue;
      const nota = notaDaSerie(e, s, peso, S.perfil.sexo);
      if (!nota) continue;
      const poe = (mus, n, direto) => { if (n > (m[mus]?.nota || 0)) m[mus] = { nota: n, ex: i.ex, kg: s.kg || 0, reps: s.reps, data: t.data, direto }; };
      poe(e.musculo, nota, true);
      for (const x of e.sec || []) poe(x, Math.round(nota * 0.8), false);
    }
  }
  return { musculos: m, geral: Math.round(GERAL.reduce((a, k) => a + (m[k]?.nota || 0), 0) / GERAL.length) };
}
/** Músculos que subiram de nível com o último treino. */
export function subiu(antes, depois) {
  return Object.keys(depois.musculos).filter((k) => nivel(depois.musculos[k].nota) > (antes.musculos[k] ? nivel(antes.musculos[k].nota) : -1));
}
/** Carga que falta no mesmo exercício para o próximo nível, mantendo as repetições. */
export function proximaCarga(k, S, exs) {
  const e = exs[k.ex], peso = pesoAtual(S.pesos), alvo = (nivel(k.nota) + 1) * 100;
  if (!k.direto || !REF[k.ex] || nivel(k.nota) >= 8) return null;
  const passo = k.kg < 20 ? 1 : 2.5;
  for (let kg = k.kg + passo; kg < k.kg * 3 + 20; kg += passo) if (notaDaSerie(e, { kg, reps: k.reps }, peso, S.perfil.sexo) >= alvo) return kg;
  return null;
}
