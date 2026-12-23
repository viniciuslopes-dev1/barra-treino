import { render } from '../vendor/preact-htm.js';
import { html, useState, useEffect, Ic, Avisos, aviso } from './ui.js';
import { S, carregar, ouvir, erroGravar, noClaude } from './store.js';
import { carregarDados } from './dados.js';
import { Hoje } from './telas/hoje.js';
import { Treino, Sessao, novoTreino } from './telas/treino.js';
import { Dieta } from './telas/dieta.js';
import { Evolucao } from './telas/evolucao.js';
import { Duelo } from './telas/duelo.js';
import { iniciar as abrirConta } from './conta.js';
import { Coach } from './telas/coach.js';
import { Inicio, Perfil } from './telas/perfil.js';

const ABAS = [['hoje', 'Hoje'], ['treino', 'Treino'], ['dieta', 'Dieta'], ['duelo', 'Duelo'], ['evolucao', 'Evolução']];
const TELAS = { hoje: Hoje, treino: Treino, dieta: Dieta, duelo: Duelo, evolucao: Evolucao, coach: Coach };

// Link de convite: ?turma=CODIGO. Fica guardado até a pessoa entrar na turma.
const deLink = noClaude() ? null : new URLSearchParams(location.search).get('turma')?.replace(/\W/g, '').slice(0, 12).toUpperCase();
if (deLink) { localStorage.setItem('barra-convite', deLink); history.replaceState(null, '', location.pathname); }
const convite = noClaude() ? null : localStorage.getItem('barra-convite');

function App() {
  const [, tick] = useState(0), [aba, setAba] = useState(convite ? 'duelo' : 'hoje'), [perfil, setPerfil] = useState(false), [opt, setOpt] = useState(convite ? { convite } : {});
  useEffect(() => {
    const t = () => tick((n) => n + 1), v = () => !document.hidden && t(); // voltar ao app depois da meia-noite troca o dia
    document.addEventListener('visibilitychange', v);
    const x = ouvir(t); return () => { x(); document.removeEventListener('visibilitychange', v); };
  }, []);
  const ir = (a, o = {}) => { setAba(a); setOpt(o); scrollTo(0, 0); };
  if (!S.perfil) return html`<${Inicio} /><${Avisos} />`;
  if (aba === 'sessao' && S.ativo) return html`<${Sessao} sair=${() => ir('treino')} /><${Avisos} />`;
  const Tela = TELAS[aba] || Treino, iniciar = (r) => { if (!S.ativo) novoTreino(r); ir('sessao'); };
  return html`${erroGravar.msg && html`<p class="erro topo-erro" role="alert">${erroGravar.msg}</p>`}<${Tela} key=${aba} opt=${opt} ir=${ir} iniciar=${iniciar} abrirPerfil=${() => setPerfil(true)} />
    <nav class="abas-baixo" aria-label="Telas">${ABAS.map(([k, n]) => html`<button aria-current=${aba === k ? 'page' : null} onClick=${() => ir(k)}><${Ic} n=${k} t="25" f=${aba === k} />${n}</button>`)}</nav>
    ${perfil && html`<${Perfil} fechar=${() => setPerfil(false)} />`}<${Avisos} />`;
}

const raiz = document.getElementById('app');
async function abrir() {
  try {
    await Promise.all([carregar(), carregarDados()]);
    raiz.textContent = '';
    render(html`<${App} />`, raiz);
    abrirConta();
  } catch (e) {
    raiz.innerHTML = '<main class="inicio"><div class="miolo"><h1>Não consegui abrir seus dados</h1><p class="motivo"></p><button class="bt">Tentar de novo</button></div></main>';
    raiz.querySelector('.motivo').textContent = `${e?.message || 'Erro desconhecido'}. Nada foi apagado.`;
    raiz.querySelector('button').onclick = () => location.reload();
  }
}
abrir();

if (!noClaude() && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  const tinha = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then((r) => r.addEventListener('updatefound', () => {
    const n = r.installing;
    n?.addEventListener('statechange', () => { if (n.state === 'installed' && tinha) aviso('Versão nova pronta. Feche e abra o app para usar.'); });
  })).catch(() => {});
}
