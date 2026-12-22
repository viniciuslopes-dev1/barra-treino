import { html, useState, useRef, useEffect, Folha, Num, Texto, Opcoes, Confirma, aviso, Ic, mil } from '../ui.js';
import * as C from '../calc.js';
import { S, salvar, hoje, noClaude, exportar, importar, apagarTudo } from '../store.js';
import { MODELOS } from '../coach.js';

const ATIV = [[1.35, 'Quase parado', 'Sentado o dia todo, poucos passos'], [1.5, 'Leve', 'Treino 3 a 4 vezes, 6 a 8 mil passos'], [1.65, 'Ativo', 'Treino 5 vezes ou trabalho em pé'], [1.8, 'Muito ativo', 'Trabalho físico e treino']];
const RITMOS = [[0.25, 'Bem leve', '0,25% do peso por semana'], [0.5, 'Tranquilo', '0,5% do peso por semana'], [0.75, 'Firme', '0,75% do peso por semana'], [1, 'No limite', '1% do peso por semana']];

export const perfilOk = (p, peso) => p.sexo && p.idade >= 18 && p.idade <= 100 && p.altura >= 120 && p.altura <= 230 && peso >= 35 && peso <= 350 && p.metaPeso >= 35 && C.imc(p.metaPeso, p.altura) >= 18.5;
const erroPerfil = (p, peso) => (p.idade && p.idade < 18 ? 'O cálculo de emagrecimento deste app é para maiores de 18 anos.'
  : p.metaPeso && p.altura >= 120 && C.imc(p.metaPeso, p.altura) < 18.5 ? `Essa meta fica abaixo do peso saudável para sua altura. O mínimo é ${C.n1(Math.ceil(18.5 * (p.altura / 100) ** 2))} kg.` : '');

function Campos({ p, muda, peso, setPeso }) {
  return html`<${Opcoes} rotulo="Sexo biológico (entra na conta do gasto)" valor=${p.sexo} mudar=${(v) => muda({ sexo: v })} ops=${[['M', 'Masculino'], ['F', 'Feminino']]} />
    <div class="dupla"><${Num} id="idade" rotulo="Idade" un="anos" valor=${p.idade} mudar=${(v) => muda({ idade: v })} /><${Num} id="altura" rotulo="Altura" un="cm" valor=${p.altura} mudar=${(v) => muda({ altura: v })} /></div>
    <div class="dupla">${setPeso && html`<${Num} id="peso" rotulo="Peso agora" un="kg" valor=${peso} mudar=${setPeso} />`}<${Num} id="meta" rotulo="Peso que você quer" un="kg" valor=${p.metaPeso} mudar=${(v) => muda({ metaPeso: v })} /></div>
    <${Opcoes} coluna rotulo="Como é seu dia, contando o treino" valor=${p.atividade} mudar=${(v) => muda({ atividade: v })} ops=${ATIV} />
    <${Opcoes} coluna rotulo="Velocidade para emagrecer" valor=${p.ritmo} mudar=${(v) => muda({ ritmo: v })} ops=${RITMOS} />
    ${erroPerfil(p, peso) && html`<p class="erro" role="alert">${erroPerfil(p, peso)}</p>`}`;
}
const Conta = ({ m }) => html`<div class="conta"><p><b>${mil(m.kcal)} kcal por dia</b> para um gasto de ${mil(m.gasto)}.</p><p>${m.prot} g de proteína, ${m.carb} g de carboidrato, ${m.gord} g de gordura.</p>${m.noPiso && html`<p>Parei no mínimo seguro. A perda vai ser mais lenta que o ritmo escolhido.</p>`}</div>`;

export function Inicio() {
  const [p, setP] = useState({ sexo: '', atividade: 1.5, ritmo: 0.75 }), [peso, setPeso] = useState(null), [msg, setMsg] = useState('');
  const arq = useRef(), ok = perfilOk(p, peso), m = ok && C.calculaMetas(p, peso);
  const comecar = () => { S.perfil = p; S.metas = m; S.pesos[hoje()] = peso; salvar('base'); scrollTo(0, 0); };
  return html`<main class="inicio"><div class="campo-azul"><h1>Treino, comida e peso na mesma barra</h1><p>Responda uma vez. O app calcula quanto você gasta e quanto comer para emagrecer sem perder músculo.</p></div>
    <div class="miolo"><${Campos} p=${p} muda=${(x) => setP({ ...p, ...x })} peso=${peso} setPeso=${setPeso} />
    ${m && html`<${Conta} m=${m} />`}
    <button class="bt" disabled=${!ok} onClick=${comecar}>Começar</button>
    <button class="link" onClick=${() => arq.current.click()}>Já tenho um backup</button>
    <input ref=${arq} type="file" accept=".json,application/json" hidden onChange=${async (e) => { try { await importar(await e.target.files[0].text()); } catch (x) { setMsg(x.message); } }} />
    ${msg && html`<p class="erro" role="alert">${msg}</p>`}
    <p class="nota">Isto não substitui médico ou nutricionista. Se você tem alguma doença, usa remédio contínuo ou está grávida, fale com um antes de fazer déficit.</p></div></main>`;
}

export function Perfil({ fechar }) {
  const [p, setP] = useState({ ...S.perfil }), [sub, setSub] = useState(null);
  const peso = C.pesoAtual(S.pesos), real = C.gastoReal(S.pesos, S.diario, S.metas, hoje()), [usaReal, setReal] = useState(!!real);
  const ok = perfilOk(p, peso), m = ok && C.calculaMetas(p, peso, usaReal ? real : null);
  const recalcular = () => { S.perfil = p; S.metas = m; salvar('base'); aviso('Metas atualizadas'); fechar(); };
  return html`<${Folha} titulo="Perfil e metas" fechar=${fechar}>
    <section class="bloco"><h3>Metas de hoje</h3><div class="linhas">
      <button onClick=${() => setSub('metas')}><span>Calorias e macros</span><b>${mil(S.metas.kcal)} kcal, ${S.metas.prot} g prot</b><${Ic} n="dir" t="18" /></button>
      <button onClick=${() => setSub('ia')}><span>IA</span><b>${noClaude() ? 'Conectada pelo Claude' : S.cfg.chave ? 'Chave salva' : 'Falta a chave'}</b><${Ic} n="dir" t="18" /></button>
      <button onClick=${() => setSub('backup')}><span>Backup</span><b>Exportar ou importar</b><${Ic} n="dir" t="18" /></button></div></section>
    <section class="bloco"><h3>Recalcular pelo seu perfil</h3><${Campos} p=${p} muda=${(x) => setP({ ...p, ...x })} peso=${peso} />
    ${real && html`<${Opcoes} coluna rotulo="Qual gasto usar" valor=${usaReal} mudar=${setReal} ops=${[[true, `Medido: ${mil(real)} kcal`, 'Calculado do que você comeu e do seu peso'], [false, 'Fórmula', 'Estimativa por peso, altura e idade']]} />`}
    ${m && html`<${Conta} m=${m} />`}<button class="bt" disabled=${!ok} onClick=${recalcular}>Usar estas metas</button></section>
    ${sub === 'metas' && html`<${Metas} fechar=${() => setSub(null)} />`}${sub === 'ia' && html`<${Chave} fechar=${() => setSub(null)} />`}${sub === 'backup' && html`<${Backup} fechar=${() => setSub(null)} />`}
  <//>`;
}
function Metas({ fechar }) {
  const [m, setM] = useState({ ...S.metas }), piso = C.pisoKcal(S.perfil.sexo), soma = (m.prot || 0) * 4 + (m.carb || 0) * 4 + (m.gord || 0) * 9;
  const baixo = !m.kcal || m.kcal < piso, muda = (k) => (v) => setM({ ...m, [k]: v });
  return html`<${Folha} titulo="Calorias e macros" fechar=${fechar} rodape=${html`<button class="bt" disabled=${baixo || !m.prot || m.carb == null || !m.gord || !m.agua} onClick=${() => { S.metas = m; salvar('base'); aviso('Metas salvas'); fechar(); }}>Salvar metas</button>`}>
    <${Num} rotulo="Calorias" un="kcal" valor=${m.kcal} mudar=${muda('kcal')} />${baixo && html`<p class="erro">O mínimo aqui é ${mil(piso)} kcal. Abaixo disso, só com acompanhamento profissional.</p>`}
    <div class="dupla"><${Num} rotulo="Proteína" un="g" valor=${m.prot} mudar=${muda('prot')} /><${Num} rotulo="Carboidrato" un="g" valor=${m.carb} mudar=${muda('carb')} /></div>
    <div class="dupla"><${Num} rotulo="Gordura" un="g" valor=${m.gord} mudar=${muda('gord')} /><${Num} rotulo="Água" un="ml" valor=${m.agua} mudar=${muda('agua')} /></div>
    <p class="nota">Os macros somam ${mil(soma)} kcal.</p><//>`;
}
export function Chave({ fechar }) {
  const [c, setC] = useState(S.cfg.chave), [m, setM] = useState(S.cfg.modelo);
  if (noClaude()) return html`<${Folha} titulo="IA" fechar=${fechar}><p>Aqui a IA usa a sua conta do Claude. Não precisa de chave.</p><//>`;
  return html`<${Folha} titulo="Ligar a IA" fechar=${fechar} rodape=${html`<button class="bt" onClick=${() => { S.cfg.chave = c.trim(); S.cfg.modelo = m; salvar('cfg'); aviso(c.trim() ? 'IA ligada' : 'Chave removida'); fechar(); }}>Salvar</button>`}>
    <ol class="passos"><li>Entre em <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">platform.claude.com</a> e crie uma conta de API.</li><li>Coloque crédito e defina um limite de gasto mensal.</li><li>Crie uma chave só para este app e cole aqui.</li></ol>
    <${Texto} id="chave" rotulo="Chave da API" tipo="password" ph="sk-ant-..." valor=${c} mudar=${setC} />
    <${Opcoes} coluna rotulo="Modelo" valor=${m} mudar=${setM} ops=${MODELOS.map(([v, n]) => [v, n])} />
    <p class="nota">A chave fica só neste aparelho e não entra no backup. Quando você usa a IA, sua pergunta e um resumo dos seus dados vão para a Anthropic. O uso da API é cobrado à parte da assinatura do Claude.</p><//>`;
}
function Backup({ fechar }) {
  const [txt, setTxt] = useState(''), [msg, setMsg] = useState(''), [apaga, setApaga] = useState(false), arq = useRef(), dentro = noClaude();
  const [pronto, setPronto] = useState(null);
  useEffect(() => { exportar().then(setPronto, () => setMsg('Não consegui montar o backup.')); }, []);
  const levar = async () => {
    try {
      if (dentro) { await navigator.clipboard.writeText(pronto); return aviso('Backup copiado'); }
      const f = new File([pronto], `treino-dieta-${hoje()}.json`, { type: 'application/json' });
      if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] });
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) { if (e.name !== 'AbortError') setMsg('Não consegui exportar. Tente de novo.'); }
  };
  const trazer = async (t) => { try { await importar(t); aviso('Backup importado'); fechar(); } catch (e) { setMsg(e.message); } };
  return html`<${Folha} titulo="Backup" fechar=${fechar}>
    <p>${dentro ? 'Copie tudo e cole no app instalado para levar seus dados.' : 'Guarde o arquivo no iCloud ou mande para você mesmo. Se apagar o app do iPhone, os dados vão junto.'}</p>
    <button class="bt" disabled=${!pronto} onClick=${levar}>${dentro ? 'Copiar backup' : 'Exportar backup'}</button>
    <h3>Importar</h3><p class="nota">Substitui o que está no app agora.</p>
    <button class="bt fraco" onClick=${() => arq.current.click()}>Escolher arquivo</button><input ref=${arq} type="file" accept=".json,application/json" hidden onChange=${async (e) => e.target.files[0] && trazer(await e.target.files[0].text())} />
    <label class="campo"><span>Ou cole o backup copiado</span><textarea rows="3" value=${txt} onInput=${(e) => setTxt(e.target.value)} /></label>${txt && html`<button class="bt fraco" onClick=${() => trazer(txt)}>Importar texto</button>`}
    ${msg && html`<p class="erro" role="alert">${msg}</p>`}
    <button class="link perigo" onClick=${() => setApaga(true)}>Apagar todos os dados</button>
    ${apaga && html`<${Confirma} titulo="Apagar todos os dados?" texto="Treinos, diário, pesos e fotos somem deste app. Não dá para desfazer. Exporte um backup antes se quiser guardar." acao="Apagar tudo" fazer=${apagarTudo} fechar=${() => setApaga(false)} />`}<//>`;
}
