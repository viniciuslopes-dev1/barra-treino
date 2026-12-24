// Gemini, do Google, pelo plano grátis. A chave é de quem usa e fica só no aparelho.
const BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';
// Cada modelo tem a própria cota grátis. Quando um acaba, some ou está cheio, a pergunta recomeça no próximo.
export const FILA = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];
const RECUSOU = ['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII', 'RECITATION'];

const erro = (texto, extra) => Object.assign(new Error(texto), extra);
async function chamar(caminho, chave, opcoes = {}) {
  if (!navigator.onLine) throw erro('A IA precisa de internet. O resto do app funciona sem.');
  let r;
  try { r = await fetch(BASE + caminho, { ...opcoes, headers: { 'content-type': 'application/json', 'x-goog-api-key': chave } }); } catch (e) {
    if (opcoes.signal?.aborted) throw e;
    throw erro('Não consegui falar com a IA. Confira sua internet.');
  }
  if (r.ok) return r;
  const e = (await r.json().catch(() => null))?.error, s = r.status, det = JSON.stringify(e?.details || '');
  console.error('Gemini', s, e?.message);
  if (det.includes('API_KEY_INVALID') || s === 401) throw erro('A chave da IA não foi aceita. Confira em Perfil.', { recusada: true });
  if (s === 403) throw erro('Esta chave não pode usar o Gemini. Crie outra no Google AI Studio.', { recusada: true });
  if (s === 429) throw erro(det.includes('PerDay') ? 'A cota grátis de hoje acabou. Ela volta de madrugada.' : 'Muitos pedidos seguidos. Espere um minuto e mande de novo.', { proximo: true });
  if (s === 404) throw erro('Este modelo do Gemini não está mais disponível.', { proximo: true });
  if (s >= 500) throw erro('A IA está sobrecarregada agora. Tente de novo em alguns minutos.', { proximo: true });
  throw erro('A IA não respondeu. Tente de novo.');
}

/** Confere a chave sem gastar cota. */
export const testar = (chave) => chamar('?pageSize=1', chave);

async function* eventos(corpo) {
  const le = corpo.getReader(), dec = new TextDecoder();
  let resto = '';
  for (;;) {
    const { done, value } = await le.read();
    resto += done ? dec.decode() : dec.decode(value, { stream: true });
    const linhas = resto.split(/\r?\n/);
    resto = done ? '' : linhas.pop();
    for (const l of linhas) if (l.startsWith('data:')) yield JSON.parse(l.slice(5));
    if (done) return;
  }
}

/** Uma resposta do modelo. As partes voltam como vieram, porque o Gemini exige a assinatura delas na volta seguinte. */
async function volta(modelo, chave, pedido, sinal, onParte) {
  const r = await chamar(`${modelo}:streamGenerateContent?alt=sse`, chave, { method: 'POST', body: JSON.stringify(pedido), signal: sinal });
  const partes = [];
  let fim = '';
  try {
    for await (const e of eventos(r.body)) {
      if (e.error) throw erro('', { proximo: true });
      if (e.promptFeedback?.blockReason) return { partes: [], fim: 'SAFETY' };
      const c = e.candidates?.[0];
      for (const p of c?.content?.parts || []) { partes.push(p); if (p.text && !p.thought) onParte(p.text); }
      if (c?.finishReason) fim = c.finishReason;
    }
  } catch (e) { if (sinal?.aborted) throw e; throw erro('A resposta da IA caiu no meio. Tente de novo.', { proximo: e.proximo }); }
  if (!fim) throw erro('A resposta da IA caiu no meio. Tente de novo.');
  return { partes, fim };
}

async function conversa(modelo, { chave, sistema, ms, tools, imagem, onTexto, sinal }) {
  const contents = ms.map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] }));
  if (imagem) contents.at(-1).parts.unshift({ inlineData: { mimeType: imagem.tipo, data: imagem.b64 } });
  const pedido = { systemInstruction: { parts: [{ text: sistema }] }, contents, tools: [{ functionDeclarations: tools.map((t) => ({ name: t.name, description: t.description, parametersJsonSchema: t.schema })) }] };
  let total = '';
  for (let i = 0; i < 8; i++) {
    if (total && !total.endsWith('\n\n')) total += '\n\n';
    const { partes, fim } = await volta(modelo, chave, pedido, sinal, (t) => { total += t; onTexto(total); });
    if (RECUSOU.includes(fim)) return { recusou: true };
    if (fim === 'MAX_TOKENS') return { texto: total.trim(), cortou: true };
    if (fim !== 'STOP') throw erro('A IA se perdeu na resposta. Tente de novo.', { proximo: true });
    const pedidos = partes.filter((p) => p.functionCall).map((p) => p.functionCall);
    if (!pedidos.length) return { texto: total.trim() };
    const feitos = pedidos.map(({ id, name, args }) => {
      let response;
      try { const t = tools.find((x) => x.name === name); if (!t) throw new Error('Ferramenta não existe.'); response = { result: t.run(args || {}) }; } catch (e) { response = { error: e.message }; }
      return { functionResponse: { ...(id ? { id } : {}), name, response } };
    });
    contents.push({ role: 'model', parts: partes }, { role: 'user', parts: feitos });
  }
  return { texto: total.trim() };
}

/** `recomecar` limpa o que o modelo anterior deixou antes de tentar o próximo. */
export async function pedir({ recomecar, ...p }) {
  let falha, cota;
  for (const modelo of FILA) {
    recomecar();
    try { return await conversa(modelo, p); } catch (e) { if (p.sinal?.aborted || !e.proximo) throw e; falha = e; if (/cota|seguidos/.test(e.message)) cota = e; }
  }
  throw cota || falha;
}
