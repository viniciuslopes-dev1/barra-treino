import { html, useState, useEffect, Folha, Texto, Confirma, Ic, aviso, dataCurta } from '../ui.js';
import { S, noClaude } from '../store.js';
import { isoDe } from '../calc.js';
import { Foguinho, CORES, NOME_COR } from '../foguinho.js';
import * as N from '../conta.js';

const Cores = ({ cor, setCor }) => html`<fieldset class="cores"><legend>Cor do seu Foguinho</legend><div>${CORES.map((_, i) => html`<button type="button" aria-pressed=${cor === i} aria-label=${NOME_COR[i]} onClick=${() => setCor(i)}><${Foguinho} cor=${i} forca="2" t="42" /></button>`)}</div></fieldset>`;

/** Conta: criar, entrar, recuperar e, já dentro, cópia dos dados e saída. */
export function FolhaConta({ fechar, modo: ini = 'criar' }) {
  const [modo, setModo] = useState(ini), [nome, setNome] = useState(''), [senha, setSenha] = useState(''), [cod, setCod] = useState(''), [cor, setCor] = useState(0), [msg, setMsg] = useState(''), [vai, setVai] = useState(false), [novo, setNovo] = useState(null);
  if (noClaude()) return html`<${Folha} titulo="Conta" fechar=${fechar}><p>Conta e duelo funcionam no app instalado no iPhone. Aqui dentro do Claude a página não consegue falar com o placar.</p><//>`;
  if (novo) return html`<${Folha} titulo="Guarde este código" fechar=${fechar} rodape=${html`<button class="bt" onClick=${fechar}>Já guardei</button>`}><p>É o único jeito de trocar a senha se você esquecer. Tire um print ou salve nas Notas.</p><p class="codigo grande">${novo}</p><button class="bt fraco" onClick=${() => navigator.clipboard.writeText(novo).then(() => aviso('Código copiado'), () => aviso('Não consegui copiar. Tire um print.'))}>Copiar código</button><//>`;
  if (N.C.id && N.C.perfil && !vai) return html`<${Dentro} fechar=${fechar} />`;
  const faz = async (e) => {
    e?.preventDefault(); setMsg(''); setVai(true);
    try {
      const c = modo === 'criar' ? await N.criarConta(nome.trim(), senha, cor) : modo === 'entrar' ? await N.entrar(nome, senha) : await N.recuperar(nome.trim(), cod.replace(/\W/g, '').toUpperCase(), senha);
      if (c) setNovo(c); else { aviso('Você entrou'); if (S.perfil) fechar(); }
    } catch (x) { setMsg(x.message); }
    setVai(false);
  };
  const T = { criar: ['Criar conta', 'Criar conta'], entrar: ['Entrar', 'Entrar'], recuperar: ['Trocar a senha', 'Trocar senha e entrar'] }[modo], ok = nome.trim().length >= 3 && senha.length >= (modo === 'entrar' ? 1 : 8) && (modo !== 'recuperar' || cod.replace(/\W/g, '').length >= 16);
  const troca = (m) => { setModo(m); setMsg(''); };
  return html`<${Folha} titulo=${T[0]} fechar=${fechar} rodape=${html`<button class="bt" disabled=${!ok || vai} onClick=${faz}>${vai ? 'Um instante' : T[1]}</button>`}><form class="form" onSubmit=${(e) => { e.preventDefault(); if (ok && !vai) faz(e); }}>
    <${Texto} id="conta-nome" rotulo="Nome no placar" ph="Como a turma te chama" valor=${nome} mudar=${setNome} />
    ${modo === 'recuperar' && html`<${Texto} id="conta-codigo" rotulo="Código de recuperação" valor=${cod} mudar=${setCod} />`}
    <${Texto} id="conta-senha" tipo="password" rotulo=${modo === 'entrar' ? 'Senha' : 'Senha, com 8 caracteres ou mais'} valor=${senha} mudar=${setSenha} />
    ${modo === 'criar' && html`<${Cores} cor=${cor} setCor=${setCor} /><p class="nota">Sua turma vê: nome, pontos do dia, foguinho, se você treinou e o nível dos músculos. Peso, medidas, fotos e comida não aparecem para ninguém.</p>`}
    ${msg && html`<p class="erro" role="alert">${msg}</p>`}
    <div class="trocas">${modo !== 'criar' && html`<button type="button" class="link" onClick=${() => troca('criar')}>Criar conta nova</button>`}${modo !== 'entrar' && html`<button type="button" class="link" onClick=${() => troca('entrar')}>Já tenho conta</button>`}${modo === 'entrar' && html`<button type="button" class="link" onClick=${() => troca('recuperar')}>Esqueci a senha</button>`}</div><button hidden type="submit" /></form><//>`;
}
function Dentro({ fechar }) {
  const p = N.C.perfil, [msg, setMsg] = useState(''), [quando, setQuando] = useState(undefined), [apaga, setApaga] = useState(false), [traz, setTraz] = useState(false), [vai, setVai] = useState(false);
  useEffect(() => { N.quandoCopia().then(setQuando, (e) => setMsg(e.message)); }, [S.cfg.copia]);
  const faz = async (f, ok) => { setMsg(''); setVai(true); try { await f(); if (ok) aviso(ok); return true; } catch (e) { setMsg(e.message); } finally { setVai(false); } };
  const restaura = async () => { if (await faz(N.restaurar, 'Seus dados voltaram')) fechar(); };
  return html`<${Folha} titulo=${p.nome} fechar=${fechar}><${Cores} cor=${p.cor} setCor=${(c) => faz(() => N.mudarCor(c))} />
    ${S.perfil && html`<label class="interr"><span>Guardar cópia na minha conta<small>Só você consegue abrir. Fotos ficam de fora.</small></span><input type="checkbox" checked=${!!S.cfg.copia} disabled=${vai} aria-label="Guardar cópia na minha conta" onChange=${(e) => { const on = e.target.checked; faz(() => N.ligarCopia(on), on ? 'Cópia guardada' : 'Cópia apagada da conta'); }} /></label>`}
    ${quando && html`<p class="nota">Última cópia em ${dataCurta(isoDe(new Date(quando)))}.</p><button class=${'bt' + (S.perfil ? ' fraco' : '')} disabled=${vai} onClick=${() => (S.perfil ? setTraz(true) : restaura())}>Trazer meus dados para este aparelho</button>`}
    ${quando === null && !S.perfil && html`<p>Você entrou, mas esta conta não tem cópia dos dados. Preencha suas metas para começar.</p><button class="bt" onClick=${fechar}>Continuar</button>`}
    ${msg && html`<p class="erro" role="alert">${msg}</p>`}
    <button class="link" onClick=${() => faz(N.sair, 'Você saiu da conta').then((x) => x && fechar())}><${Ic} n="sair" t="20" />Sair da conta</button>
    <button class="link perigo" onClick=${() => setApaga(true)}>Apagar minha conta</button>
    ${traz && html`<${Confirma} titulo="Trocar os dados deste aparelho?" texto="O que está aqui agora é substituído pela cópia guardada na conta." acao="Trazer a cópia" fazer=${restaura} fechar=${() => setTraz(false)} />`}
    ${apaga && html`<${Confirma} titulo="Apagar sua conta?" texto="Pontos, turmas e a cópia guardada somem do placar para sempre. Os dados deste aparelho continuam." acao="Apagar conta" fazer=${() => faz(N.apagarConta, 'Conta apagada').then((x) => x && fechar())} fechar=${() => setApaga(false)} />`}<//>`;
}
