import { html, useState, useRef, useEffect, Folha, Num, Texto, Opcoes, Confirma, aviso, Ic, mil, entregar } from '../ui.js';
import * as C from '../calc.js';
import { S, salvar, hoje, noClaude, exportar, importar, apagarTudo } from '../store.js';
import { MODELOS, testarChave } from '../coach.js';
import { FolhaLeve } from './treino.js';
import { Foguinho } from '../foguinho.js';
import { Simbolo } from '../barra.js';
import { FolhaConta } from './conta.js';
import { C as Placar } from '../conta.js';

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
const Conta = ({ m }) => html`<div class="cx resumo-meta"><p><b>${mil(m.kcal)} kcal</b> por dia<br /><span class="nota">Você gasta perto de ${mil(m.gasto)}.</span></p><div class="fatos"><div class="fato"><span>Proteína</span><b>${m.prot} g</b></div><div class="fato"><span>Carbo</span><b>${m.carb} g</b></div><div class="fato"><span>Gordura</span><b>${m.gord} g</b></div></div>${m.noPiso && html`<p class="nota">Parei no mínimo seguro. A perda vai ser mais lenta que o ritmo escolhido.</p>`}</div>`;

export function Inicio() {
  const [p, setP] = useState({ sexo: '', atividade: 1.5, ritmo: 0.75 }), [peso, setPeso] = useState(null), [entra, setEntra] = useState(false), [traz, setTraz] = useState(false);
  const ok = perfilOk(p, peso), m = ok && C.calculaMetas(p, peso);
  const comecar = () => { S.perfil = p; S.metas = m; S.pesos[hoje()] = peso; salvar('base'); scrollTo(0, 0); };
  return html`<main class="inicio"><div class="capa"><p class="marca-nome"><${Simbolo} t="44" />Barra</p><${Foguinho} forca="3" t="132" adesivo /><h1>Vamos calcular suas metas</h1><p>Com seis respostas o app estima quanto você gasta e quanto comer para emagrecer sem perder músculo.</p></div>
    <div class="miolo"><${Campos} p=${p} muda=${(x) => setP({ ...p, ...x })} peso=${peso} setPeso=${setPeso} />
    ${m && html`<${Conta} m=${m} />`}
    <button class="bt" disabled=${!ok} onClick=${comecar}>Começar</button>
    <div class="trocas">${!noClaude() && html`<button class="link" onClick=${() => setEntra(true)}>Entrar na minha conta</button>`}<button class="link" onClick=${() => setTraz(true)}>Já tenho um backup</button></div>${traz && html`<${Folha} titulo="Trazer backup" fechar=${() => setTraz(false)}><p>Escolha o arquivo do backup ou cole o texto que você copiou no outro app.</p><${Trazer} fim=${() => scrollTo(0, 0)} /><//>`}${entra && html`<${FolhaConta} modo="entrar" fechar=${() => setEntra(false)} />`}
    <p class="nota">Isto não substitui médico ou nutricionista. Se você tem alguma doença, usa remédio contínuo ou está grávida, fale com um antes de fazer déficit.</p></div></main>`;
}

export function Perfil({ fechar }) {
  const [p, setP] = useState({ ...S.perfil }), [sub, setSub] = useState(null);
  const peso = C.pesoAtual(S.pesos), real = C.gastoReal(S.pesos, S.diario, S.metas, hoje()), [usaReal, setReal] = useState(!!real);
  const ok = perfilOk(p, peso), m = ok && C.calculaMetas(p, peso, usaReal ? real : null);
  const recalcular = () => { S.perfil = p; S.metas = m; salvar('base'); aviso('Metas atualizadas'); fechar(); };
  return html`<${Folha} titulo="Perfil e metas" fechar=${fechar}>
    <div class="linhas">${[['conta', 'perfil', 'Conta', noClaude() ? 'No app instalado' : Placar.perfil?.nome || 'Entrar ou criar'], ['metas', 'alvo', 'Metas', `${mil(S.metas.kcal)} kcal, ${S.metas.prot} g prot`], ['ia', 'coach', 'IA', noClaude() ? 'Pelo Claude' : S.cfg.chave ? 'Ligada' : 'Desligada'], ['lembretes', 'sino', 'Lembretes', S.lembretes ? `${Object.values(S.lembretes).filter((x) => x.on).length} ligados` : 'Nenhum'], ['leve', 'leve', 'Semana leve', S.descarga?.fim >= hoje() ? 'Marcada' : 'Programar'], ['backup', 'nuvem', 'Backup', '']].map(([k, ic, n, v]) => html`<button onClick=${() => setSub(k)}><${Ic} n=${ic} t="22" f /><span>${n}</span><b>${v}</b><${Ic} n="dir" t="16" /></button>`)}</div>
    <section class="bloco"><h3>Recalcular pelo seu perfil</h3><${Campos} p=${p} muda=${(x) => setP({ ...p, ...x })} peso=${peso} />
    ${real && html`<${Opcoes} coluna rotulo="Qual gasto usar" valor=${usaReal} mudar=${setReal} ops=${[[true, `Medido: ${mil(real)} kcal`, 'Calculado do que você comeu e do seu peso'], [false, 'Fórmula', 'Estimativa por peso, altura e idade']]} />`}
    ${m && html`<${Conta} m=${m} />`}<button class="bt" disabled=${!ok} onClick=${recalcular}>Usar estas metas</button></section>
    ${sub === 'conta' && html`<${FolhaConta} fechar=${() => setSub(null)} />`}${sub === 'metas' && html`<${Metas} fechar=${() => setSub(null)} />`}${sub === 'ia' && html`<${Chave} fechar=${() => setSub(null)} />`}${sub === 'lembretes' && html`<${Lembretes} fechar=${() => setSub(null)} />`}${sub === 'leve' && html`<${FolhaLeve} fechar=${() => setSub(null)} />`}${sub === 'backup' && html`<${Backup} fechar=${() => setSub(null)} />`}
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
const D7 = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'], TODO = [0, 1, 2, 3, 4, 5, 6];
const PADRAO = { peso: { on: true, hora: '07:00', dias: TODO }, treino: { on: true, hora: '18:00', dias: [0, 1, 2, 3, 4] }, agua: { on: false, hora: '15:00', dias: TODO }, diario: { on: true, hora: '21:00', dias: TODO } };
const LEMB = [['peso', 'Pesar ao acordar', 'Pesar antes de comer'], ['treino', 'Treino', 'Treino do dia'], ['agua', 'Água', 'Beber água'], ['diario', 'Fechar o diário', 'Lançar o que comi hoje']];
/** Sem servidor não há notificação: os lembretes viram eventos com alarme no Calendário do iPhone. */
function Lembretes({ fechar }) {
  const [l, setL] = useState(() => S.lembretes || PADRAO), [msg, setMsg] = useState(''), muda = (k, x) => setL({ ...l, [k]: { ...l[k], ...x } }), lig = LEMB.filter(([k]) => l[k].on && l[k].dias.length && l[k].hora);
  const levar = async () => { try { if (await entregar('lembretes-barra.ics', C.calendario(lig.map(([k,, t]) => ({ id: k, titulo: t, hora: l[k].hora, dias: l[k].dias, min: k === 'treino' ? 60 : 10 })), hoje()), 'text/calendar')) { S.lembretes = l; salvar('base'); aviso('Abra o arquivo e toque em adicionar'); } } catch (e) { setMsg(e.message || 'Não consegui criar o arquivo.'); } };
  return html`<${Folha} titulo="Lembretes" fechar=${fechar} rodape=${html`<button class="bt" disabled=${!lig.length} onClick=${levar}>Criar no Calendário</button>`}><div>${LEMB.map(([k, n]) => html`<div key=${k}><label class="interr"><span>${n}</span>${l[k].on && html`<input type="time" aria-label=${`Hora: ${n}`} value=${l[k].hora} onChange=${(e) => muda(k, { hora: e.target.value })} />`}<input type="checkbox" checked=${l[k].on} aria-label=${n} onChange=${(e) => muda(k, { on: e.target.checked })} /></label>
      ${k === 'treino' && l[k].on && html`<div class="dias7" style="padding:10px 0">${D7.map((d, i) => html`<button aria-pressed=${l[k].dias.includes(i)} aria-label=${['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'][i]} onClick=${() => muda(k, { dias: l[k].dias.includes(i) ? l[k].dias.filter((x) => x !== i) : [...l[k].dias, i] })}>${d}</button>`)}</div>`}</div>`)}</div>
    <p class="nota">O app gera um arquivo de calendário com alarme. No iPhone, abra o arquivo e confirme para adicionar todos. Se mudar os horários depois, apague os antigos no Calendário.</p>${msg && html`<p class="erro">${msg}</p>`}<//>`;
}
export function Chave({ fechar }) {
  const [pv, setPv] = useState(S.cfg.provedor), [cs, setCs] = useState({ gemini: S.cfg.chaveGemini, claude: S.cfg.chave }), [m, setM] = useState(MODELOS.some(([v]) => v === S.cfg.modelo) ? S.cfg.modelo : MODELOS[0][0]), [msg, setMsg] = useState(''), [indo, setIndo] = useState(false);
  if (noClaude()) return html`<${Folha} titulo="IA" fechar=${fechar}><p>Aqui a IA usa a sua conta do Claude. Não precisa de chave.</p><//>`;
  const g = pv === 'gemini';
  const guardar = async () => {
    const k = cs[pv].replace(/\s/g, ''); let nota = k ? 'IA ligada' : 'Chave removida';
    if (k) {
      if (g === k.startsWith('sk-ant-')) return setMsg(g ? 'Esta chave é do Claude. Escolha Claude acima ou cole a do Gemini.' : 'Esta não parece uma chave do Claude. Ela começa com sk-ant-.');
      setMsg(''); setIndo(true);
      try { await testarChave(pv, k, m); } catch (e) { if (e.recusada) { setIndo(false); return setMsg(e.message.replace(' Confira em Perfil.', ' Copie de novo e confira se ela está ativa.').replace(' em Perfil', ' abaixo')); } nota = 'Chave salva, mas não consegui conferir agora'; }
    }
    Object.assign(S.cfg, { provedor: pv, modelo: m, [g ? 'chaveGemini' : 'chave']: k }); salvar('cfg'); aviso(nota); fechar();
  };
  return html`<${Folha} titulo="Ligar a IA" fechar=${fechar} rodape=${html`<button class="bt" disabled=${indo} onClick=${guardar}>${indo ? 'Conferindo a chave' : 'Salvar'}</button>`}>
    <${Opcoes} rotulo="Qual IA" valor=${pv} mudar=${(v) => { setPv(v); setMsg(''); }} ops=${[['gemini', 'Gemini, grátis'], ['claude', 'Claude, pago']]} />
    ${g ? html`<ol class="passos"><li>Entre no <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a> com a sua conta do Google.</li><li>Crie uma chave de API. Não ligue o faturamento.</li><li>Copie a chave e cole aqui.</li></ol>`
      : html`<ol class="passos"><li>Entre em <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">platform.claude.com</a> e crie uma conta de API.</li><li>Coloque crédito e defina um limite de gasto mensal.</li><li>Crie uma chave só para este app e cole aqui.</li></ol>`}
    <${Texto} key=${pv} id="chave" rotulo=${g ? 'Chave do Gemini' : 'Chave da API'} tipo="password" ph=${g ? 'Cole a chave' : 'sk-ant-...'} valor=${cs[pv]} mudar=${(v) => setCs({ ...cs, [pv]: v })} />${msg && html`<p class="erro" role="alert">${msg}</p>`}
    ${!g && html`<${Opcoes} coluna rotulo="Modelo" valor=${m} mudar=${setM} ops=${MODELOS.map(([v, n]) => [v, n])} />`}
    ${g ? html`<p class="nota">No plano grátis, o Google pode usar o que você manda para melhorar os produtos dele, e pessoas podem ler. Por isso o app não envia idade, pesagens, medidas, sono nem fome. Vão sua pergunta, a foto, sexo, altura, metas, tendência do peso, treinos e o que comeu. Não escreva dados pessoais nem mande foto com rosto.</p><p class="nota">A cota diária é do Google e pode mudar. A chave fica só neste aparelho e não entra no backup.</p>`
      : html`<p class="nota">A chave fica só neste aparelho e não entra no backup. Quando você usa a IA, sua pergunta e um resumo dos seus dados vão para a Anthropic. O uso da API é cobrado à parte da assinatura do Claude.</p>`}<//>`;
}
/** Backup por arquivo ou por texto colado. A versão de dentro do Claude só consegue copiar texto. */
function Trazer({ fim }) {
  const [txt, setTxt] = useState(''), [msg, setMsg] = useState(''), arq = useRef();
  const trazer = async (t) => { try { await importar(t); aviso('Backup importado'); fim(); } catch (e) { setMsg(e.message); } };
  return html`<button class="bt fraco" onClick=${() => arq.current.click()}>Escolher arquivo</button><input ref=${arq} type="file" accept=".json,application/json" hidden onChange=${async (e) => e.target.files[0] && trazer(await e.target.files[0].text())} />
    <label class="campo"><span>Ou cole o backup copiado</span><textarea rows="3" value=${txt} onInput=${(e) => setTxt(e.target.value)} /></label>${txt && html`<button class="bt fraco" onClick=${() => trazer(txt)}>Importar texto</button>`}
    ${msg && html`<p class="erro" role="alert">${msg}</p>`}`;
}
function Backup({ fechar }) {
  const [msg, setMsg] = useState(''), [apaga, setApaga] = useState(false), dentro = noClaude();
  const [pronto, setPronto] = useState(null);
  useEffect(() => { exportar().then(setPronto, () => setMsg('Não consegui montar o backup.')); }, []);
  const levar = async () => {
    try {
      if (dentro) { await navigator.clipboard.writeText(pronto); return aviso('Backup copiado'); }
      await entregar(`barra-backup-${hoje()}.json`, pronto, 'application/json');
    } catch (e) { if (e.name !== 'AbortError') setMsg('Não consegui exportar. Tente de novo.'); }
  };
  return html`<${Folha} titulo="Backup" fechar=${fechar}>
    <p>${dentro ? 'Copie tudo e cole no app instalado para levar seus dados.' : 'Guarde o arquivo no iCloud ou mande para você mesmo. Se apagar o app do iPhone, os dados vão junto.'}</p>
    <button class="bt" disabled=${!pronto} onClick=${levar}>${dentro ? 'Copiar backup' : 'Exportar backup'}</button>
    <h3>Importar</h3><p class="nota">Substitui o que está no app agora.</p>
    <${Trazer} fim=${fechar} />
    ${msg && html`<p class="erro" role="alert">${msg}</p>`}
    <button class="link perigo" onClick=${() => setApaga(true)}>Apagar todos os dados</button>
    ${apaga && html`<${Confirma} titulo="Apagar todos os dados?" texto="Treinos, diário, pesos e fotos somem deste app. Não dá para desfazer. Exporte um backup antes se quiser guardar." acao="Apagar tudo" fazer=${apagarTudo} fechar=${() => setApaga(false)} />`}<//>`;
}
