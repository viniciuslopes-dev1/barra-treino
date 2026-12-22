import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/calc.js';
import { insights } from '../js/insights.js';

const P = { sexo: 'M', idade: 30, altura: 178, atividade: 1.5, ritmo: 0.75, metaPeso: 82 };
const H = '2026-12-22';
const serie = (n, f) => Object.fromEntries(Array.from({ length: n }, (_, i) => [C.somaDias(H, i - n + 1), f(i)]));
const dia = (kcal, p = 180) => ({ itens: [{ kcal, p, c: 0, g: 0 }] });
const treino = (data, ex, sets) => ({ data, inicio: +C.deIso(data), itens: [{ ex, sets: sets.map(([kg, reps]) => ({ kg, reps, ok: true })) }] });

test('metas: déficit, macros fecham e piso segura', () => {
  const m = C.calculaMetas(P, 95);
  assert.equal(Math.round(C.basal(P, 95)), 1918);
  assert.ok(Math.abs(m.gasto - m.kcal - 0.0075 * 95 * 1100) < 10);
  assert.ok(Math.abs(m.prot * 4 + m.carb * 4 + m.gord * 9 - m.kcal) < 6);
  const f = C.calculaMetas({ ...P, sexo: 'F', altura: 155, idade: 60, atividade: 1.2, ritmo: 1 }, 60);
  assert.equal(f.kcal, 1200); assert.ok(f.noPiso);
});
test('ritmo e gasto real recuperam os valores usados para gerar os dados', () => {
  const pesos = serie(29, (i) => 95 - i * (0.7 / 7) + (i % 2 ? 0.3 : -0.3));
  assert.ok(Math.abs(C.ritmo(pesos, H) + 0.7) < 0.08);
  const g = C.gastoReal(pesos, serie(29, () => dia(2000)), { kcal: 2000 }, H);
  assert.ok(Math.abs(g - 2770) < 80, String(g));
  assert.ok(C.previsao(pesos, 82, H).semanas > 10);
});
test('sem dados suficientes devolve null', () => {
  assert.equal(C.ritmo(serie(4, () => 90), H), null);
  assert.equal(C.ritmo(serie(8, () => 90), H), null);
  assert.equal(C.gastoReal({}, {}, { kcal: 2000 }, H), null);
});
test('datas atravessam mês, ano e semana', () => {
  assert.equal(C.somaDias('2026-12-31', 1), '2027-01-01');
  assert.equal(C.difDias('2026-02-27', '2026-03-01'), 2);
  assert.equal(C.inicioSemana('2026-12-27'), '2026-12-21');
});
test('progressão dupla', () => {
  const it = { series: 3, min: 8, max: 12, inc: 2.5 };
  const h = (...ts) => C.historico(ts.map((s, i) => treino(C.somaDias(H, i), 'x', s)), 'x');
  assert.equal(C.sugestao(it, []), null);
  assert.equal(C.sugestao(it, h([[60, 12], [60, 12], [60, 12]])).kg, 62.5);
  assert.deepEqual([C.sugestao(it, h([[60, 12], [60, 10], [60, 9]])).kg, C.sugestao(it, h([[60, 12], [60, 10], [60, 9]])).reps], [60, 10]);
  assert.equal(C.sugestao(it, h([[60, 12], [60, 12]])).kg, 60); // faltou série
  assert.equal(C.sugestao(it, h([[60, 6], [60, 5]], [[60, 6], [60, 5]])).kg, 57.5);
  assert.equal(C.sugestao(it, h([[0, 12], [0, 12], [0, 12]])).kg, 0);
});
test('anilhas', () => {
  assert.deepEqual(C.anilhas(100, 20).lado, [25, 15]);
  assert.deepEqual(C.anilhas(62.5, 20), { lado: [20, 1.25], sobra: 0 });
  assert.equal(C.anilhas(61, 20).sobra, 1);
  assert.ok(C.anilhas(10, 20).abaixo);
});
test('gordura pela fita', () => {
  const v = C.gorduraFita(P, { cintura: 100, pescoco: 40 });
  assert.ok(v > 22 && v < 27, String(v));
  assert.equal(C.gorduraFita({ ...P, sexo: 'F' }, { cintura: 80, pescoco: 33 }), null);
});
test('próxima ficha segue a ordem', () => {
  const r = [{ id: 'a' }, { id: 'b' }];
  assert.equal(C.proximaRotina(r, []).id, 'a');
  assert.equal(C.proximaRotina(r, [{ rotina: 'a', inicio: 1 }]).id, 'b');
  assert.equal(C.proximaRotina(r, [{ rotina: 'b', inicio: 2 }, { rotina: 'zz', inicio: 3 }]).id, 'a');
});
test('insights: platô, perda rápida e proteína', () => {
  const S = { perfil: P, metas: { kcal: 2000, prot: 190, gasto: 2700 }, treinos: [], pesos: serie(29, () => 95), diario: serie(29, () => dia(2000, 90)) };
  let t = insights(S, {}, H).map((i) => i.titulo).join('|');
  assert.match(t, /peso parou/); assert.match(t, /Proteína baixa/); assert.match(t, /gasto real/);
  t = insights({ ...S, pesos: serie(29, (i) => 95 - i * 0.25) }, {}, H)[0].titulo;
  assert.match(t, /rápido demais/);
  assert.match(insights({ ...S, pesos: {}, diario: {} }, {}, H)[0].titulo, /Ainda não dá/);
});
