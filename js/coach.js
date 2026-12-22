import * as C from './calc.js';
import { S, hoje, noClaude, lancar, salvar, id } from './store.js';
import { buscarAl, buscarEx, ex, histEx, mapaEx } from './dados.js';
import { insights, NOMES } from './insights.js';

export const REFS = ['Café', 'Almoço', 'Lanche', 'Jantar', 'Ceia'];
export const MODELOS = [['claude-opus-5-6', 'Opus 5.6, o mais capaz'], ['claude-sonnet-5-6', 'Sonnet 5.6, mais barato']];

const PAPEL = `Você é o coach de treino e dieta dentro do app do usuário. O objetivo dele é emagrecer mantendo músculo, e ele já entende de academia: fale de igual para igual, em português do Brasil, direto e curto.

Como agir:
- Use os dados do app que vêm na mensagem. Cite os números dele. Se faltar dado para concluir, diga o que falta registrar.
- Recomende uma mudança por vez, a mais importante.
- Para criar ou mudar ficha, lançar comida ou mudar metas, use as ferramentas propor_*. Elas mostram um cartão que ele confere e aplica. Nunca diga que já salvou: diga que está no cartão para ele confirmar.
- Antes de propor ficha, use buscar_exercicio para pegar os ids certos. Antes de lançar comida, use buscar_alimento e calcule as gramas; se não achar, estime e avise.
- Em foto de prato, diga o que você vê, as gramas estimadas e o que é incerto (óleo, molho, tamanho do prato).
- Pedido de cardápio: use propor_cardapio com comida comum no Brasil, fechando as metas dele por dia. Se os dias forem iguais, mande um cartão só com todos os dias. Rótulo em foto: use propor_alimento com os valores convertidos para 100 g.
- Texto simples: parágrafos curtos, listas com "- " e **negrito** quando ajudar. Sem tabelas e sem títulos.

Limites:
- Não proponha menos de 1500 kcal por dia para homem ou 1200 para mulher, nem perda acima de 1% do peso por semana, nem jejum prolongado, desidratação, laxante, diurético, hormônio ou remédio para emagrecer. Se ele pedir, explique o motivo e ofereça o caminho seguro.
- Dor no peito, desmaio, dor articular forte, doença ou remédio de uso contínuo: oriente a procurar um médico. Não dê diagnóstico.
- Se aparecerem sinais de transtorno alimentar (compulsão, vômito, medo intenso de comer), pare de falar em déficit, acolha e sugira ajuda profissional.`;

const r1 = (v) => (v == null ? null : Math.round(v * 10) / 10);

/** Resumo enxuto do que o app sabe, enviado junto da pergunta. */
export function contexto() {
  const h = hoje(), { perfil, metas } = S, exs = mapaEx();
  const d = S.diario[h] || {}, t = C.somaItens(d.itens), ad = C.aderencia(S.diario, metas, h);
  return {
    hoje: h, dia_da_semana: C.deIso(h).toLocaleDateString('pt-BR', { weekday: 'long' }), hora: new Date().toTimeString().slice(0, 5),
    perfil, metas,
    peso: { tendencia: r1(C.pesoAtual(S.pesos)), kg_por_semana: r1(C.ritmo(S.pesos, h)), gasto_real_kcal: C.gastoReal(S.pesos, S.diario, metas, h), ultimas: C.listaPesos(S.pesos).slice(-10) },
    medidas_ultima: S.medidas[S.medidas.length - 1] || null,
    hoje_comido: { kcal: Math.round(t.kcal), prot: r1(t.p), carb: r1(t.c), gord: r1(t.g), itens: (d.itens || []).map((i) => `${i.ref}: ${i.nome} ${i.q} g, ${i.kcal} kcal, ${i.p} g prot`) },
    hoje_extra: { agua_ml: d.agua, passos: d.passos, cardio_min: d.cardio, sono_h: d.sono, fome_1a5: d.fome, energia_1a5: d.energia },
    ultimos_14_dias: ad,
    fichas: S.rotinas.map((r) => ({ id: r.id, nome: r.nome, exercicios: r.itens.map((i) => `${ex(i.ex).nome} ${i.series}x${i.min}-${i.max}`) })),
    ultimos_treinos: S.treinos.slice(-6).map((x) => ({ data: x.data, nome: x.nome, itens: x.itens.map((i) => `${ex(i.ex).nome}: ${C.feitas(i).map((s) => `${s.kg}x${s.reps}${s.rir != null ? ` RIR${s.rir}` : ''}`).join(', ')}`) })),
    semana_leve: S.descarga, cardapio_dias_preenchidos: Object.keys(S.plano).filter((k) => Object.keys(S.plano[k]).length).map(Number),
    series_7_dias: C.seriesPorMusculo(S.treinos, exs, C.somaDias(h, -6), h),
    alertas_do_app: insights(S, exs, h).slice(0, 5).map((i) => i.titulo),
  };
}

const num = { type: 'number' }, txt = { type: 'string' }, int = { type: 'integer' };
const obj = (properties, required = Object.keys(properties)) => ({ type: 'object', properties, required, additionalProperties: false });

/** Ferramentas da IA. `propor` recebe o cartão que a tela mostra para o usuário confirmar. */
export function ferramentas(propor) {
  const cartao = (c) => { propor({ id: id(), ...c }); return 'Cartão mostrado. O usuário ainda precisa tocar em aplicar.'; };
  return [
    { name: 'buscar_alimento', description: 'Busca na tabela de alimentos do app. Devolve valores por 100 g.', schema: obj({ termo: txt }),
      run: ({ termo }) => buscarAl(termo).slice(0, 8).map((a) => ({ nome: a.nome, kcal: a.kcal, prot: a.p, carb: a.c, gord: a.g })) },
    { name: 'buscar_exercicio', description: `Busca exercícios do app por nome, por músculo ou pelos dois. Músculos: ${Object.keys(NOMES).join(', ')}.`, schema: obj({ termo: txt, musculo: { type: 'string', enum: Object.keys(NOMES) } }, []),
      run: ({ termo = '', musculo }) => buscarEx(termo, musculo).slice(0, 25).map((e) => ({ id: e.id, nome: e.nome, musculo: e.musculo, equipamento: e.eq })) },
    { name: 'ver_historico', description: 'Cargas e repetições das últimas sessões de um exercício.', schema: obj({ exercicio_id: txt }),
      run: ({ exercicio_id }) => histEx(exercicio_id).slice(-8).map((x) => ({ data: x.data, series: x.sets.map((s) => `${s.kg}x${s.reps}`), rm_estimado: r1(x.melhor.kg ? x.melhor.v : null) })) },
    { name: 'propor_ficha', description: 'Mostra uma ficha de treino para o usuário aplicar. Para mudar uma ficha que existe, passe o id dela em substituir_id e mande a ficha completa.',
      schema: obj({ nome: txt, substituir_id: txt, itens: { type: 'array', items: obj({ exercicio_id: txt, series: int, rep_min: int, rep_max: int, descanso_seg: int, obs: txt, aquecimento: { type: 'integer', description: 'Séries de aquecimento, 0 a 3' }, tecnica_ultima_serie: { type: 'string', enum: ['normal', 'drop_set', 'falha'] }, biset_com_proximo: { type: 'boolean', description: 'true junta com o exercício seguinte, sem descanso entre eles' } }, ['exercicio_id', 'series', 'rep_min', 'rep_max', 'descanso_seg']) } }, ['nome', 'itens']),
      run: ({ nome, substituir_id, itens }) => {
        const m = mapaEx(), ruins = itens.filter((i) => !m[i.exercicio_id]).map((i) => i.exercicio_id);
        if (!itens.length || ruins.length) throw new Error(`Ids que não existem: ${ruins.join(', ') || 'lista vazia'}. Use buscar_exercicio.`);
        if (substituir_id && !S.rotinas.some((r) => r.id === substituir_id)) throw new Error('substituir_id não existe.');
        return cartao({ tipo: 'ficha', nome: String(nome), alvo: substituir_id || null, itens: itens.map((i) => ({ ex: i.exercicio_id, series: lim(i.series, 1, 10), min: lim(i.rep_min, 1, 50), max: lim(Math.max(i.rep_max, i.rep_min), 1, 60), desc: lim(i.descanso_seg, 0, 600), inc: 2.5, obs: i.obs || '', ...(i.aquecimento > 0 ? { aq: lim(i.aquecimento, 0, 3) } : {}), ...(i.tecnica_ultima_serie === 'drop_set' ? { tec: 'D' } : i.tecnica_ultima_serie === 'falha' ? { tec: 'F' } : {}), ...(i.biset_com_proximo ? { bi: true } : {}) })) });
      } },
    { name: 'propor_refeicao', description: 'Mostra alimentos para o usuário lançar no diário de hoje. Macros são do total da porção, não por 100 g.',
      schema: obj({ refeicao: { type: 'string', enum: REFS }, itens: { type: 'array', items: obj({ nome: txt, gramas: num, kcal: num, prot: num, carb: num, gord: num }) } }),
      run: ({ refeicao, itens }) => {
        if (!REFS.includes(refeicao) || !itens.length) throw new Error(`refeicao deve ser uma de: ${REFS.join(', ')}, com pelo menos um item.`);
        return cartao({ tipo: 'refeicao', ref: refeicao, itens: comidas(itens) });
      } },
    { name: 'propor_cardapio', description: 'Mostra o cardápio completo de um ou mais dias da semana para o usuário salvar. Daí sai a lista de compras. Macros são do total da porção.',
      schema: obj({ dias: { type: 'array', items: { type: 'integer' }, description: '0 = segunda, 6 = domingo' }, refeicoes: { type: 'array', items: obj({ refeicao: { type: 'string', enum: REFS }, itens: { type: 'array', items: obj({ nome: txt, gramas: num, kcal: num, prot: num, carb: num, gord: num }) } }) } }),
      run: ({ dias, refeicoes }) => {
        const ds = [...new Set(dias)].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort();
        if (!ds.length || !refeicoes.length || refeicoes.some((r) => !REFS.includes(r.refeicao) || !r.itens.length)) throw new Error('Mande dias de 0 a 6 e refeições com pelo menos um item.');
        const refs = refeicoes.map((r) => ({ ref: r.refeicao, itens: comidas(r.itens) })), kcal = refs.flatMap((r) => r.itens).reduce((s, i) => s + i.kcal, 0), piso = C.pisoKcal(S.perfil.sexo);
        if (kcal < piso) throw new Error(`O dia soma ${kcal} kcal e o app não aceita cardápio abaixo de ${piso}.`);
        return cartao({ tipo: 'cardapio', dias: ds, refs });
      } },
    { name: 'propor_alimento', description: 'Mostra um alimento lido do rótulo para o usuário cadastrar. Valores por 100 g ou 100 ml.', schema: obj({ nome: txt, kcal: num, prot: num, carb: num, gord: num, porcao_g: num }),
      run: ({ nome, porcao_g, ...v }) => {
        const [kcal, prot, carb, gord] = ['kcal', 'prot', 'carb', 'gord'].map((k) => r1(+v[k]));
        if (!String(nome).trim() || [kcal, prot, carb, gord].some((x) => !Number.isFinite(x) || x < 0) || kcal > 900 || prot + carb + gord > 102) throw new Error('Os valores não cabem em 100 g. Confira o rótulo.');
        return cartao({ tipo: 'alimento', nome: String(nome).trim(), kcal: Math.round(kcal), prot, carb, gord, porcao: porcao_g > 0 ? r1(+porcao_g) : 100 });
      } },
    { name: 'propor_metas', description: 'Mostra novas metas diárias para o usuário aplicar.', schema: obj({ kcal: num, prot: num, carb: num, gord: num, motivo: txt }),
      run: ({ kcal, prot, carb, gord, motivo }) => {
        const piso = C.pisoKcal(S.perfil.sexo);
        if (![kcal, prot, carb, gord].every((v) => Number.isFinite(v) && v >= 0)) throw new Error('Valores inválidos.');
        if (kcal < piso) throw new Error(`O app não aceita meta abaixo de ${piso} kcal.`);
        if (Math.abs(prot * 4 + carb * 4 + gord * 9 - kcal) > kcal * 0.08) throw new Error('Os macros não fecham com as calorias.');
        return cartao({ tipo: 'metas', kcal: Math.round(kcal), prot: Math.round(prot), carb: Math.round(carb), gord: Math.round(gord), motivo: String(motivo) });
      } },
  ];
}
function comidas(l) {
  const its = l.map((i) => ({ nome: String(i.nome), q: r1(+i.gramas), kcal: Math.round(+i.kcal), p: r1(+i.prot), c: r1(+i.carb), g: r1(+i.gord) }));
  if (its.some((i) => !(i.q > 0) || [i.kcal, i.p, i.c, i.g].some((v) => !Number.isFinite(v) || v < 0))) throw new Error('Valores precisam ser números positivos.');
  return its;
}
const lim = (v, a, b) => Math.min(b, Math.max(a, Math.round(v)));

export function aplicar(c) {
  if (c.tipo === 'refeicao') lancar(hoje(), c.ref, c.itens);
  if (c.tipo === 'metas') { S.metas = { ...S.metas, kcal: c.kcal, prot: c.prot, carb: c.carb, gord: c.gord }; salvar('base'); }
  if (c.tipo === 'alimento') { S.alimentos.push({ id: 'm' + id(), nome: c.nome, porcao: c.porcao, kcal: c.kcal, p: c.prot, c: c.carb, g: c.gord, proprio: 1 }); salvar('base'); }
  if (c.tipo === 'cardapio') { const p = { ...S.plano }; for (const d of c.dias) { p[d] = {}; for (const r of c.refs) p[d][r.ref] = (p[d][r.ref] || []).concat(r.itens.map((i) => ({ ...i, id: id() }))); } S.plano = p; salvar('base'); }
  if (c.tipo === 'ficha') {
    const r = S.rotinas.find((x) => x.id === c.alvo);
    if (r) Object.assign(r, { nome: c.nome, itens: c.itens }); else S.rotinas.push({ id: id(), nome: c.nome, itens: c.itens });
    salvar('base');
  }
}

// ---------- Conversa ----------

export const pronto = () => noClaude() || !!S.cfg.chave;

/** Manda a conversa e devolve o texto final. `onTexto` recebe o texto até agora. */
export async function perguntar({ mensagens, imagem, onTexto, propor, sinal }) {
  const tools = ferramentas(propor);
  const ms = mensagens.slice(-16).map((m) => ({ role: m.de === 'eu' ? 'user' : 'assistant', content: m.texto || '(foto)' }));
  while (ms[0]?.role !== 'user') ms.shift();
  const ult = ms[ms.length - 1];
  ult.content = `<dados_do_app>\n${JSON.stringify(contexto())}\n</dados_do_app>\n\n${ult.content}`;
  return noClaude() ? peloClaude({ ms, tools, imagem, onTexto, sinal }) : pelaChave({ ms, tools, imagem, onTexto, sinal });
}

async function peloClaude({ ms, tools, imagem, onTexto, sinal }) {
  const sample = await window.claude.use('sample');
  if (!sample) throw new Error('A IA não está disponível nesta visualização.');
  ms[0].content = `${PAPEL}\n\n---\n\n${ms[0].content}`;
  try {
    const r = await sample(ms, {
      modelTier: 'complex', signal: sinal, onText: ({ text }) => onTexto(text), ...(imagem ? { images: [imagem] } : {}),
      tools: tools.map((t) => ({ name: t.name, description: t.description, inputSchema: t.schema, execute: async (i) => t.run(i) })),
    });
    return r.text;
  } catch (e) {
    if (e?.code === 'not_granted') throw new Error('Você precisa permitir que esta página use o Claude. Mande de novo e toque em permitir.');
    if (e?.code === 'rate_limited') throw new Error('Limite de uso atingido. Espere alguns minutos e mande de novo.');
    throw e;
  }
}

let sdk;
async function pelaChave({ ms, tools, imagem, onTexto, sinal }) {
  if (!navigator.onLine) throw new Error('A IA precisa de internet. O resto do app funciona sem.');
  const { Anthropic, betaTool } = await (sdk ||= import('../vendor/anthropic.js'));
  // A chave é do próprio dono do app e fica só neste aparelho; por isso a chamada sai direto do navegador.
  const client = new Anthropic({ apiKey: S.cfg.chave, dangerouslyAllowBrowser: true });
  if (imagem) {
    const b64 = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(imagem); });
    const u = ms[ms.length - 1];
    u.content = [{ type: 'image', source: { type: 'base64', media_type: imagem.type, data: b64 } }, { type: 'text', text: u.content }];
  }
  let total = '';
  try {
    const runner = client.beta.messages.toolRunner({
      model: S.cfg.modelo, max_tokens: 16000, max_iterations: 10, stream: true, thread: false,
      thinking: { type: 'adaptive' }, output_config: { effort: 'medium' },
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      system: [{ type: 'text', text: PAPEL, cache_control: { type: 'ephemeral' } }],
      tools: tools.map((t) => betaTool({ name: t.name, description: t.description, inputSchema: t.schema, run: async (i) => JSON.stringify(await t.run(i)) })),
      messages: ms,
    }, { signal: sinal });
    let fim;
    for await (const stream of runner) {
      if (total && !total.endsWith('\n\n')) total += '\n\n';
      stream.on('text', (delta) => { total += delta; onTexto(total); });
      fim = await stream.finalMessage();
    }
    if (fim?.stop_reason === 'refusal') return total.trim() || 'Não posso ajudar com esse pedido. Tente perguntar de outro jeito.';
    if (fim?.stop_reason === 'max_tokens') total += '\n\n(A resposta foi cortada por tamanho. Peça para continuar.)';
    return total.trim();
  } catch (e) {
    if (e instanceof Anthropic.APIUserAbortError) throw e;
    if (e instanceof Anthropic.AuthenticationError) throw new Error('A chave da IA não foi aceita. Confira em Perfil.');
    if (e instanceof Anthropic.PermissionDeniedError) throw new Error('Sua chave não tem acesso a este modelo.');
    if (e instanceof Anthropic.RateLimitError) throw new Error('Limite de uso atingido. Espere um minuto e mande de novo.');
    if (e instanceof Anthropic.APIConnectionError) throw new Error('Não consegui falar com a IA. Confira sua internet.');
    if (e instanceof Anthropic.APIError && /credit/i.test(e.message)) throw new Error('Sua conta da API está sem crédito.');
    throw e;
  }
}
