import test from 'node:test';
import assert from 'node:assert/strict';
import { ferramentas, aplicar, contexto } from '../js/coach.js';
import { S, hoje } from '../js/store.js';
import { somaDias } from '../js/calc.js';

const abre = () => { const c = []; const f = Object.fromEntries(ferramentas((x) => c.push(x)).map((t) => [t.name, t.run])); return [f, c]; };
const ovo = { nome: 'Ovo cozido', gramas: 100, kcal: 146, prot: 13.3, carb: 0.6, gord: 9.5 };
S.perfil = { sexo: 'M', altura: 178, idade: 30 }; S.metas = { kcal: 2000, prot: 160, carb: 200, gord: 60 };

test('entrada incompleta ou de tipo errado é recusada com explicação', () => {
  const [f, c] = abre();
  assert.throws(() => f.propor_refeicao({ refeicao: 'Café' }), /falta itens/);
  assert.throws(() => f.propor_refeicao({ refeicao: 'Café', itens: [{ ...ovo, kcal: '146' }] }), /itens\[0\]\.kcal: esperava um número/);
  assert.throws(() => f.propor_refeicao({ refeicao: 'Brunch', itens: [ovo] }), /use um destes/);
  assert.throws(() => f.propor_ficha(undefined), /falta nome/);
  assert.equal(c.length, 0);
});
test('comida impossível para as gramas é recusada', () => {
  const [f] = abre();
  assert.throws(() => f.propor_refeicao({ refeicao: 'Café', itens: [{ ...ovo, kcal: 1460 }] }), /não cabem em 100 g/);
});
test('refeição entra no dia em que foi proposta, inclusive ontem', () => {
  const [f, c] = abre(), ontem = somaDias(hoje(), -1);
  f.propor_refeicao({ refeicao: 'Jantar', dia: 'ontem', itens: [ovo] }); f.propor_refeicao({ refeicao: 'Café', itens: [ovo] });
  assert.deepEqual(c.map((x) => x.dia), [ontem, hoje()]);
  aplicar(c[0]);
  assert.equal(S.diario[ontem].itens[0].ref, 'Jantar'); assert.equal(S.diario[hoje()], undefined);
});
test('metas e cardápio abaixo do piso são recusados', () => {
  const [f] = abre();
  assert.throws(() => f.propor_metas({ kcal: 900, prot: 100, carb: 50, gord: 33, motivo: 'x' }), /1500/);
  assert.throws(() => f.propor_cardapio({ dias: [0], refeicoes: [{ refeicao: 'Café', itens: [ovo] }] }), /1500/);
});
test('a IA recebe os cartões que já mostrou', () => {
  const [f, c] = abre();
  f.propor_refeicao({ refeicao: 'Café', itens: [ovo] }); c[0].feito = 1;
  S.chat = [{ de: 'ia', texto: 'ok', cartoes: c }];
  const r = contexto().cartoes_recentes[0];
  assert.equal(r.situacao, 'aplicado'); assert.match(r.itens, /Ovo cozido 100 g, 146 kcal/);
});
test('o resumo para o plano grátis deixa de fora idade, pesagens e medidas', () => {
  S.pesos = { [hoje()]: 95 }; S.medidas = [{ data: hoje(), cintura: 101 }];
  const c = contexto(true), t = JSON.stringify(c);
  assert.equal(c.perfil.idade, undefined); assert.equal(c.peso.ultimas, undefined); assert.ok(!t.includes('cintura') && !t.includes('fome_1a5'));
  assert.equal(c.metas.kcal, 2000); assert.equal(contexto().perfil.idade, 30);
});
