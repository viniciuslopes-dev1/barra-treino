import { S } from './store.js';
import { historico } from './calc.js';

let foods = [], lib = [];
export async function carregarDados() {
  const j = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`Não achei ${u}`); return r.json(); };
  [foods, lib] = await Promise.all([j('data/foods.json'), j('data/exercises.json')]);
}
export const limpa = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const todosEx = () => [...S.exercicios, ...lib];
export const mapaEx = () => Object.fromEntries(todosEx().map((e) => [e.id, e]));
export const ex = (i) => todosEx().find((e) => e.id === i) || { id: i, nome: 'Exercício removido', musculo: 'outro', sec: [], proprio: 1 };
export const todosAl = () => [...S.alimentos, ...foods];

function buscar(lista, termo, texto) {
  const ps = limpa(termo).split(/\s+/).filter(Boolean);
  return lista.map((x) => {
    const t = limpa(texto(x)), palavras = t.split(/[^a-z0-9]+/);
    let nota = 0;
    for (const p of ps) {
      const i = palavras.findIndex((w) => w.startsWith(p));
      if (i >= 0) nota += 10 - Math.min(i, 5) + (palavras[i] === p ? 3 : 0);
      else if (t.includes(p)) nota += 1;
      else return null;
    }
    return { x, nota: nota - t.length / 60 };
  }).filter(Boolean).sort((a, b) => b.nota - a.nota).map((r) => r.x);
}
export const buscarAl = (t) => buscar(todosAl(), t, (a) => a.nome).slice(0, 40);
export const buscarEx = (t, musculo) => {
  const l = todosEx().filter((e) => !musculo || e.musculo === musculo);
  return t.trim() ? buscar(l, t, (e) => e.nome) : l;
};
export function recentes() {
  const v = new Map();
  for (const d of Object.keys(S.diario).sort().reverse().slice(0, 21)) for (const i of S.diario[d].itens || []) {
    if (i.fid && !v.has(i.fid)) v.set(i.fid, i.q);
  }
  const al = Object.fromEntries(todosAl().map((a) => [a.id, a]));
  return [...v].map(([f, q]) => al[f] && { ...al[f], ultima: q }).filter(Boolean).slice(0, 15);
}
export const histEx = (i) => historico(S.treinos, i);

const MEDIDAS = [
  [/^arroz.*cozid|^arroz com feij/, [['colher de servir', 45], ['escumadeira', 90]]],
  [/^feijao.*cozid|^lentilha.*cozid|^grao/, [['concha', 90], ['meia concha', 45]]],
  [/^ovo, de galinha, inteiro/, [['1 ovo', 50], ['2 ovos', 100], ['3 ovos', 150]]],
  [/^ovo, de galinha, clara/, [['1 clara', 33], ['3 claras', 100]]],
  [/^pao, trigo, frances/, [['1 unidade', 50], ['meio', 25]]],
  [/^pao.*forma/, [['1 fatia', 25], ['2 fatias', 50]]],
  [/^banana/, [['1 média', 80]]], [/^maca|^pera|^laranja/, [['1 média', 140]]], [/^mamao/, [['1 fatia', 170]]],
  [/^whey|^albumina/, [['1 dosador', 30]]], [/^aveia/, [['1 colher de sopa', 15], ['3 colheres', 45]]],
  [/^azeite|^oleo/, [['1 fio', 5], ['1 colher de sopa', 12]]], [/^manteiga|^margarina/, [['1 ponta de faca', 5], ['1 colher de sopa', 12]]],
  [/^leite (int|semi|des)|^refrigerante|^cerveja|^suco/, [['1 copo', 200], ['1 lata', 350]]],
  [/^cafe, inf/, [['1 xícara', 50]]], [/^iogurte/, [['1 pote', 170]]],
  [/^frango|^carne|^porco|^peixe|^tilapia|^pescada|^salmao|^merluza/, [['1 filé pequeno', 100], ['1 filé grande', 150]]],
  [/^queijo/, [['1 fatia', 25]]], [/^tapioca, goma/, [['1 tapioca', 80]]], [/^pasta de amendoim/, [['1 colher de sopa', 15]]],
  [/^alface|^rucula|^couve/, [['1 prato raso', 40]]], [/^batata|^mandioca/, [['1 porção', 130]]], [/^pizza/, [['1 fatia', 110]]],
];
export const medidas = (a) => (a.porcao ? [['1 porção', a.porcao]] : MEDIDAS.find(([r]) => r.test(limpa(a.nome)))?.[1] || []);
