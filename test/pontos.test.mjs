import test from 'node:test';
import assert from 'node:assert/strict';
import { pontosDoDia, foguinho, vivo } from '../js/pontos.js';
import { notaDaRazao, notaDaSerie, niveis, nivel, subiu, proximaCarga } from '../js/niveis.js';
import { somaDias } from '../js/calc.js';

const metas = { kcal: 2000, prot: 150, carb: 200, gord: 60, agua: 3000 };
const come = (kcal, p) => [{ kcal, p, c: 0, g: 0 }];
const treino = (data, n = 3) => ({ data, itens: [{ ex: 'x', sets: Array.from({ length: n }, () => ({ ok: true, kg: 50, reps: 10 })) }] });
const est = (diario = {}, treinos = []) => ({ metas, diario, treinos });

test('dia completo vale 100', () => {
  const d = '2026-12-16', r = pontosDoDia(est({ [d]: { itens: come(2050, 150), agua: 3000, passos: 6000 } }, [treino(d)]), d);
  assert.equal(r.total, 100); assert.equal(r.treinou, true);
});
test('comer pouco não pontua como bater a meta', () => {
  const d = '2026-12-16', p = (k) => pontosDoDia(est({ [d]: { itens: come(k, 0) } }), d).total;
  assert.equal(p(700), 0); assert.equal(p(1200), 20); assert.equal(p(1900), 30); assert.equal(p(2600), 20);
});
test('treino conta com 3 séries e só 5 dias por semana', () => {
  const seg = '2026-12-14', dias = Array.from({ length: 6 }, (_, i) => somaDias(seg, i)), S = est({}, dias.map((d) => treino(d)));
  assert.deepEqual(dias.map((d) => pontosDoDia(S, d).total), [40, 40, 40, 40, 40, 0]);
  assert.equal(pontosDoDia(est({}, [treino(seg, 2)]), seg).total, 0);
});
const seguidos = (ini, n, pula = []) => { const o = {}; for (let i = 0; i < n; i++) if (!pula.includes(i)) o[somaDias(ini, i)] = { itens: come(2000, 0) }; return est(o); };
test('foguinho: hoje pendente não apaga, um dia perdido apaga', () => {
  const i = '2026-12-01';
  assert.equal(foguinho(seguidos(i, 5), somaDias(i, 5)).n, 5);
  assert.equal(foguinho(seguidos(i, 5), somaDias(i, 6)).n, 0);
  assert.equal(foguinho(est(), i).n, 0);
});
test('escudo cobre um dia perdido e no máximo dois ficam guardados', () => {
  const i = '2026-12-01', a = foguinho(seguidos(i, 10, [8]), somaDias(i, 9));
  assert.equal(a.n, 9); assert.equal(a.escudos, 0); assert.equal(a.mapa[somaDias(i, 8)], 'escudo');
  assert.equal(foguinho(seguidos(i, 28), somaDias(i, 27)).escudos, 2);
});
test('foguinho dos outros apaga quando a pessoa some', () => {
  const p = { foguinho: 9, foguinho_ate: '2026-12-10', escudos: 1 };
  assert.equal(vivo(p, '2026-12-12'), 9); assert.equal(vivo(p, '2026-12-13'), 0);
});

const sup = { id: 'Barbell_Bench_Press_-_Medium_Grip', musculo: 'peito', sec: ['triceps'] }, exs = { [sup.id]: sup };
const S = (kg, reps = 1, extra = {}) => ({ perfil: { sexo: 'M' }, pesos: { '2026-12-01': 80 }, treinos: [{ data: '2026-12-01', itens: [{ ex: sup.id, sets: [{ ok: true, kg, reps, ...extra }] }] }] });
test('nota sobe com a força e fica entre 1 e 999', () => {
  assert.equal(nivel(notaDaRazao(0.1)), 0); assert.equal(nivel(notaDaRazao(1)), 4); assert.equal(nivel(notaDaRazao(9)), 8);
  let a = 0; for (let k = 0.05; k < 3; k += 0.01) { const n = notaDaRazao(k); assert.ok(n >= a && n >= 1 && n <= 999); a = n; }
  assert.ok(notaDaSerie(sup, { kg: 60, reps: 5 }, 60, 'F') > notaDaSerie(sup, { kg: 60, reps: 5 }, 60, 'M'));
});
test('músculo auxiliar leva 80%, aquecimento e série não feita ficam fora', () => {
  const r = niveis(S(96), exs).musculos;
  assert.equal(r.triceps.nota, Math.round(r.peito.nota * 0.8)); assert.equal(r.triceps.direto, false);
  assert.deepEqual(niveis(S(96, 1, { t: 'A' }), exs).musculos, {}); assert.deepEqual(niveis(S(96, 1, { ok: false }), exs).musculos, {});
});
test('subida de nível e carga para o próximo', () => {
  const a = niveis(S(60, 8), exs), alvo = proximaCarga(a.musculos.peito, S(60, 8), exs), b = niveis(S(alvo, 8), exs);
  assert.ok(alvo > 60); assert.equal(nivel(b.musculos.peito.nota), nivel(a.musculos.peito.nota) + 1); assert.ok(subiu(a, b).includes('peito')); assert.deepEqual(subiu(a, a), []);
});
