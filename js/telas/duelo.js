import { html, useState, useEffect, Folha, Texto, Opcoes, Confirma, Ic, Topo, aviso, dataCurta } from '../ui.js';
import * as C from '../calc.js';
import { S, hoje, noClaude } from '../store.js';
import { mapaEx } from '../dados.js';
import { pontosDoDia, foguinho, vivo, chama, REGRAS, ATIVO } from '../pontos.js';
import { niveis, nivel, NIVEIS, GERAL } from '../niveis.js';
import { NOMES } from '../insights.js';
import { Foguinho } from '../foguinho.js';
import { Placa } from '../placa.js';
import { FolhaConta } from './conta.js';
import * as N from '../conta.js';

const LETRA = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const TOQUES = { bora: 'Bora treinar!', respeito: 'Respeito!', retrovisor: 'Tô te vendo no retrovisor', revanche: 'Semana que vem tem revanche' };
const pt = (n) => `${n} ${n === 1 ? 'ponto' : 'pontos'}`;
const diasN = (n) => `${n} ${n === 1 ? 'dia seguido' : 'dias seguidos'}`;

export function Duelo({ ir, abrirPerfil, opt }) {
  const h = hoje(), dentro = noClaude(), [f, setF] = useState(opt?.convite && !dentro ? (N.C.id ? 'entrar' : 'conta') : null), fg = foguinho(S, h), p = pontosDoDia(S, h), t = N.C.turma, logado = !!N.C.id;
  useEffect(() => { if (dentro) return; const le = () => !document.hidden && N.C.id && N.lerTurma().catch(() => {}); le(); const i = setInterval(le, 30000); return () => clearInterval(i); }, []);
  const m = t && placarSemana(t, h);
  return html`<main><${Topo} cor="rubro" titulo="Duelo" sub=${`${dataCurta(C.inicioSemana(h))} a ${dataCurta(C.somaDias(C.inicioSemana(h), 6))}, ${fim(h)}`} ir=${ir} abrirPerfil=${abrirPerfil}
      baixo=${m && (m.length === 2 ? html`<${Balanca} m=${m} />` : m.length > 2 ? html`<${Podio} m=${m} />` : html`<div class="solo"><${Foguinho} cor=${m[0].cor} forca=${Math.max(1, chama(m[0].fogo))} t="120" adesivo /><p>Falta seu rival. Mande o código para ele entrar na turma.</p></div>`)} />
    <div class="miolo">
    ${N.C.erro && logado && html`<p class="erro" role="alert">${N.C.erro}</p>`}
    ${dentro ? html`<section class="cx"><h2>Seu placar, por enquanto sozinho</h2><p class="nota">Competir com outra pessoa funciona no app instalado no iPhone. Aqui dentro do Claude a página não fala com o placar.</p></section>`
      : !logado ? html`<section class="cx chamada"><div class="rivais"><${Foguinho} cor="0" forca="2" t="92" /><b>x</b><${Foguinho} cor="1" forca="2" t="92" vira /></div><h2>Chame alguém para o duelo</h2><p>Quem treina e registra ganha pontos. Toda segunda zera, e quem fez mais na semana leva.</p><button class="bt" onClick=${() => setF('conta')}>Criar conta</button><button class="link centro" onClick=${() => setF('login')}>Já tenho conta</button></section>`
      : N.C.turmas.length === 0 ? html`<section class="cx"><h2>Monte a turma</h2><p class="nota">Um cria e passa o código. O outro entra com ele. Cabem até 10 pessoas.</p><div class="acoes"><button class="bt" onClick=${() => setF('criar')}>Criar turma</button><button class="bt fraco" onClick=${() => setF('entrar')}>Tenho um código</button></div></section>`
      : !t ? html`<p class="nota">Buscando o placar.</p>` : html`<${Turma} t=${t} m=${m} h=${h} setF=${setF} />`}
    <section class="cx"><div class="cab-cx"><h2>Hoje</h2><b class="pts">${p.total}<small> de 100</small></b></div><ul class="regras">${REGRAS.map(([k, v, nome, txt]) => html`<li key=${k} class=${p.feito[k] ? 'ok' : ''}><i><${Ic} n=${p.feito[k] ? 'ok' : 'mais'} t="16" /></i><span>${nome}<small>${txt}</small></span><b>${v}</b></li>`)}</ul></section>
    <${Fogo} fg=${fg} h=${h} hojeP=${p.total} cor=${N.C.perfil?.cor || 0} />
    </div>
    ${(f === 'conta' || f === 'login') && html`<${FolhaConta} modo=${f === 'login' ? 'entrar' : 'criar'} fechar=${() => setF(opt?.convite && N.C.id && !N.C.turmas.length ? 'entrar' : null)} />`}
    ${f === 'criar' && html`<${CriarTurma} fechar=${() => setF(null)} />`}${f === 'entrar' && html`<${EntrarTurma} codigo=${opt?.convite} fechar=${() => setF(null)} />`}
    ${f === 'turmas' && html`<${Turmas} abre=${setF} fechar=${() => setF(null)} />`}</main>`;
}
const fim = (h) => { const r = C.difDias(h, C.somaDias(C.inicioSemana(h), 6)); return r === 0 ? 'termina hoje' : r === 1 ? 'falta 1 dia' : `faltam ${r} dias`; };

/** Junta o que veio do banco com os pontos de agora deste aparelho. */
function placarSemana(t, h) {
  const seg = C.inicioSemana(h), dias = Array.from({ length: 7 }, (_, i) => C.somaDias(seg, i));
  return t.membros.map((p) => {
    const d = Object.fromEntries(t.dias.filter((x) => x.usuario === p.id).map((x) => [x.dia, x])), eu = p.id === N.C.id;
    if (eu) { const x = pontosDoDia(S, h); if (x.total >= (d[h]?.pontos || 0)) d[h] = { pontos: x.total, treinou: x.treinou }; }
    return { ...p, eu, dias: dias.map((x) => d[x] || null), total: dias.reduce((s, x) => s + (d[x]?.pontos || 0), 0), treinos: dias.filter((x) => d[x]?.treinou).length, fogo: eu ? Math.max(foguinho(S, h).n, vivo(p, h)) : vivo(p, h) };
  }).sort((a, b) => b.total - a.total || (a.nome < b.nome ? -1 : 1));
}

/** A barra que pende para quem tem mais pontos. */
function Balanca({ m }) {
  const e = m.find((x) => x.eu) || m[0], d = m.find((x) => x !== e), dif = d.total - e.total, ang = Math.max(-11, Math.min(11, (dif / Math.max(80, e.total + d.total)) * 42));
  const lado = (x, s) => { const n = Math.min(6, Math.ceil(x.total / 70)); return html`<g>${Array.from({ length: n }, (_, i) => { const a = 74 - i * 8, X = 160 + s * (140 - i * 15); return html`<rect key=${i} x=${X - 6.5} y=${110 - a / 2} width="13" height=${a} rx="4" fill=${['#16181A', '#FFC60A', '#fff'][i % 3]} />`; })}<g transform=${`translate(${160 + s * 104 - 42} ${n ? -22 : 14})`}><${Foguinho} cor=${x.cor} forca=${Math.min(2, Math.max(x.total ? 1 : 0, chama(x.fogo)))} t="86" vira=${s > 0} adesivo /></g></g>`; };
  const frase = !dif ? (e.total ? 'Empate' : 'Começa agora') : `+${Math.abs(dif)}`;
  return html`<div class="balanca"><div class="lados">${[e, d].map((x) => html`<div key=${x.id} class=${x.total && x.total >= Math.max(e.total, d.total) ? 'ganha' : ''}><span>${x.eu ? 'Você' : x.nome}</span><b>${x.total}</b></div>`)}</div>
    <svg viewBox="0 0 320 186" role="img" aria-label=${`${e.nome} ${pt(e.total)}, ${d.nome} ${pt(d.total)}`}><path d="M160 110 214 186H106Z" fill="#16181A" /><g class="viga" style=${`transform:rotate(${ang.toFixed(1)}deg)`}><path d="M2 110H318" stroke="#16181A" stroke-width="9" />${lado(e, -1)}${lado(d, 1)}</g><text x="160" y="166" text-anchor="middle" class=${dif ? 'dif' : 'dif pequena'}>${frase}</text></svg></div>`;
}
const Podio = ({ m }) => html`<ol class="podio">${m.map((x, i) => html`<li key=${x.id} class=${x.eu ? 'eu' : ''}><b>${i + 1}</b><${Foguinho} cor=${x.cor} forca=${Math.min(2, chama(x.fogo))} t="42" adesivo /><span>${x.eu ? 'Você' : x.nome}<i><u style=${`width:${m[0].total ? (x.total / m[0].total) * 100 : 0}%`} /></i></span><b>${x.total}</b></li>`)}</ol>`;

/** Dia a dia dos dois: um sobe da barra, o outro desce. */
function Confronto({ m, hj }) {
  const e = m.find((x) => x.eu) || m[0], d = m.find((x) => x !== e), pts = (x, i) => x.dias[i]?.pontos || 0, alt = (v) => `height:${v ? 8 + Math.min(100, v) * 0.92 : 0}%`;
  return html`<div class="confronto" role="group" aria-label="Pontos por dia"><b class="quem">${e.eu ? 'Você' : e.nome}</b><div class="dias-duelo">${LETRA.map((l, i) => { const a = pts(e, i), b = pts(d, i), f = i > hj; return html`<div key=${i} class=${i === hj ? 'hj' : ''} role="img" aria-label=${`${l}: ${a} a ${b}`}><small>${f ? '' : a}</small><span class="de-cima"><u class=${a > b ? 'g' : ''} style=${alt(a)} /></span><i>${l}</i><span class="de-baixo"><u class=${b > a ? 'g' : ''} style=${alt(b)} /></span><small>${f ? '' : b}</small></div>`; })}</div><b class="quem">${d.eu ? 'Você' : d.nome}</b></div>`;
}
function Turma({ t, m, h, setF }) {
  const seg = C.inicioSemana(h), hj = C.difDias(seg, h), outros = m.filter((x) => !x.eu), [toque, setToque] = useState(null), vit = vitorias(t, seg), nomeDe = (id) => (id === N.C.id ? 'Você' : t.membros.find((x) => x.id === id)?.nome || 'Alguém');
  return html`<section class="cx"><div class="cab-cx"><h2>${t.nome}</h2><button class="link" onClick=${() => setF('turmas')}>Turmas</button></div>
      ${outros.length === 0 ? html`<${Convite} t=${t} />` : html`${m.length === 2 ? html`<${Confronto} m=${m} hj=${hj} />` : html`<div class="tabela-semana"><div class="linha-semana titulo-semana"><span />${LETRA.map((l, i) => html`<i class=${i === hj ? 'hj' : ''}>${l}</i>`)}</div>${m.map((x) => html`<div class="linha-semana" key=${x.id}><span><${Foguinho} cor=${x.cor} forca=${Math.min(2, chama(x.fogo))} t="30" />${x.eu ? 'Você' : x.nome}<small>${x.fogo ? diasN(x.fogo) : 'foguinho apagado'}</small></span>${x.dias.map((d, i) => html`<i key=${i} class=${(d?.pontos >= ATIVO ? 'fez' : '') + (d?.treinou ? ' tr' : '')} aria-label=${`${LETRA[i]}: ${d?.pontos || 0}${d?.treinou ? ', treinou' : ''}`}>${i <= hj ? d?.pontos || 0 : ''}</i>`)}</div>`)}</div><p class="nota">Pontos por dia. O traço embaixo marca dia de treino.</p>`}`}
      ${outros.length > 0 && html`<div class=${outros.length === 1 ? 'cutuca' : 'acoes finas'}>${outros.slice(0, 3).map((x) => html`<button key=${x.id} class=${outros.length === 1 ? 'bt fraco' : ''} onClick=${() => setToque(x)}><${Ic} n="mais1" t="18" f />Cutucar ${x.nome}</button>`)}</div>`}
      ${t.toques.length > 0 && outros.length > 0 && html`<ul class="toques">${t.toques.slice(0, 3).map((x) => html`<li key=${x.id}><b>${nomeDe(x.de)}</b> para <b>${x.para === N.C.id ? 'você' : nomeDe(x.para)}</b>: ${TOQUES[x.tipo]}</li>`)}</ul>`}</section>
    ${vit.semanas.length > 0 && outros.length > 0 && html`<section class="cx"><h2>Semanas vencidas</h2><ul class="vitorias">${m.map((x) => html`<li key=${x.id}><${Foguinho} cor=${x.cor} t="30" /><span>${x.eu ? 'Você' : x.nome}</span><b>${vit.n[x.id] || 0}</b></li>`)}</ul><p class="nota">Semana passada: ${vit.semanas[0].dono ? `${nomeDe(vit.semanas[0].dono)} fez ${pt(vit.semanas[0].pontos)}` : 'empate'}.</p></section>`}
    ${outros.length > 0 && html`<${Musculos} m=${m} />`}
    ${toque && html`<${Folha} titulo=${`Cutucar ${toque.nome}`} fechar=${() => setToque(null)}><p class="nota">Aparece no app na próxima vez que a pessoa abrir.</p>${Object.entries(TOQUES).map(([k, txt]) => html`<button class="bt fraco" key=${k} onClick=${async () => { try { await N.tocar(toque.id, k); aviso(`Enviado para ${toque.nome}`); } catch (e) { aviso(e.message); } setToque(null); }}>${txt}</button>`)}<//>`}`;
}
/** Quem venceu cada semana já encerrada. Empate não conta para ninguém. */
export function vitorias(t, seg) {
  const s = {}, n = {};
  for (const x of t.semanas) if (x.semana < seg && x.pontos > 0) (s[x.semana] ||= []).push(x);
  const semanas = Object.keys(s).sort().reverse().map((k) => { const l = s[k].sort((a, b) => b.pontos - a.pontos), dono = l[1]?.pontos === l[0].pontos ? null : l[0].usuario; if (dono) n[dono] = (n[dono] || 0) + 1; return { semana: k, dono, pontos: Number(l[0].pontos) }; });
  return { semanas, n };
}
function Musculos({ m }) {
  const eu = m.find((x) => x.eu), outros = m.filter((x) => !x.eu), [r, setR] = useState(outros[0].id), rival = outros.find((x) => x.id === r) || outros[0], loc = niveis(S, mapaEx()).musculos, a = (k) => loc[k]?.nota ?? eu.musculos?.[k], b = (k) => rival.musculos?.[k];
  const l = GERAL.filter((k) => a(k) || b(k)), g = l.filter((k) => (a(k) || 0) > (b(k) || 0)).length, p = l.filter((k) => (a(k) || 0) < (b(k) || 0)).length;
  return html`<section class="cx"><h2>Músculo a músculo</h2>${outros.length > 1 && html`<${Opcoes} rotulo="Comparar com" valor=${rival.id} mudar=${setR} ops=${outros.map((x) => [x.id, x.nome])} />`}
    ${l.length ? html`<p class="nota">Você ganha em ${g}, ${rival.nome} em ${p}.</p><ul class="versus">${l.map((k) => { const x = a(k), y = b(k), c = (v) => (v ? html`${NIVEIS[nivel(v)][0]}<small>${v}</small>` : 'Sem nível'); return html`<li key=${k}><${Placa} n=${x ? nivel(x) : null} t="34" /><span class=${(x || 0) > (y || 0) ? 'g' : ''}>${c(x)}</span><b>${NOMES[k].split(' ')[0]}</b><span class=${(y || 0) > (x || 0) ? 'g' : ''}>${c(y)}</span><${Placa} n=${y ? nivel(y) : null} t="34" /></li>`; })}</ul>` : html`<p class="nota">Assim que alguém registrar séries com carga, a comparação aparece aqui.</p>`}</section>`;
}
function Convite({ t }) {
  const link = `${location.origin}${location.pathname}?turma=${t.codigo}`, texto = `Entra no meu duelo no Barra. O código da turma é ${t.codigo}.`;
  const manda = async () => { try { if (navigator.share) await navigator.share({ text: texto, url: link }); else { await navigator.clipboard.writeText(`${texto} ${link}`); aviso('Convite copiado'); } } catch (e) { if (e.name !== 'AbortError') aviso('Não consegui abrir o compartilhamento. Passe o código.'); } };
  return html`<p class="codigo">${t.codigo}</p><button class="bt" onClick=${manda}><${Ic} n="convite" t="20" f />Mandar convite</button><p class="nota">A outra pessoa instala o app, cria a conta e digita este código em Duelo.</p>`;
}
function Fogo({ fg, h, hojeP, cor }) {
  const dias = Array.from({ length: 28 }, (_, i) => C.somaDias(C.inicioSemana(h), i - 21));
  return html`<section class="cx fogo"><div class="fogo-topo"><${Foguinho} cor=${cor} forca=${chama(fg.n)} t="96" /><div><h2>${fg.n ? diasN(fg.n) : 'Foguinho apagado'}</h2><p class="nota">${fg.hojeOk ? 'Hoje já está garantido.' : `Faltam ${pt(ATIVO - hojeP)} hoje para ${fg.n ? 'manter' : 'acender'}.`}${fg.recorde > fg.n ? ` Recorde: ${fg.recorde}.` : ''}</p></div></div>
    <div class="calor">${dias.map((d) => html`<i key=${d} class=${`${fg.mapa[d] || ''}${d === h ? ' hj' : ''}`} aria-label=${`${dataCurta(d)}: ${fg.mapa[d] === 'fogo' ? 'feito' : fg.mapa[d] === 'escudo' ? 'escudo usado' : 'sem pontos suficientes'}`}>${fg.mapa[d] === 'escudo' ? html`<${Ic} n="escudo" t="15" f />` : d > h ? '' : C.deIso(d).getDate()}</i>`)}</div>
    <p class="escudos"><${Ic} n="escudo" t="22" f /><span><b>${fg.escudos} de 2 escudos</b><small>Um dia com ${ATIVO} pontos ou mais mantém a sequência. A cada 7 dias você ganha um escudo, que cobre um dia perdido.</small></span></p></section>`;
}
function CriarTurma({ fechar }) {
  const [n, setN] = useState(''), [msg, setMsg] = useState(''), [vai, setVai] = useState(false);
  return html`<${Folha} titulo="Criar turma" fechar=${fechar} rodape=${html`<button class="bt" disabled=${n.trim().length < 3 || vai} onClick=${async () => { setVai(true); try { await N.criarTurma(n.trim()); fechar(); } catch (e) { setMsg(e.message); setVai(false); } }}>Criar turma</button>`}><${Texto} id="turma-nome" rotulo="Nome da turma" ph="Irmãos de ferro" valor=${n} mudar=${setN} />${msg && html`<p class="erro" role="alert">${msg}</p>`}<//>`;
}
function EntrarTurma({ fechar, codigo }) {
  const [c, setC] = useState(codigo || ''), [msg, setMsg] = useState(''), [vai, setVai] = useState(false);
  return html`<${Folha} titulo="Entrar na turma" fechar=${fechar} rodape=${html`<button class="bt" disabled=${c.trim().length < 5 || vai} onClick=${async () => { setVai(true); setMsg(''); try { await N.entrarTurma(c.trim().toUpperCase()); localStorage.removeItem('barra-convite'); aviso('Você entrou na turma'); fechar(); } catch (e) { setMsg(e.message); setVai(false); } }}>Entrar</button>`}><${Texto} id="turma-codigo" rotulo="Código da turma" valor=${c} mudar=${setC} />${msg && html`<p class="erro" role="alert">${msg}</p>`}<//>`;
}
function Turmas({ abre, fechar }) {
  const [sai, setSai] = useState(null), t = N.C.turma;
  return html`<${Folha} titulo="Turmas" fechar=${fechar}>${N.C.turmas.length > 1 && html`<${Opcoes} coluna rotulo="Mostrar" valor=${N.C.sel} mudar=${(id) => { N.escolherTurma(id).catch(() => {}); fechar(); }} ops=${N.C.turmas.map((x) => [x.id, x.nome, `Código ${x.codigo}`])} />`}
    ${t && html`<h3>Convidar para ${t.nome}</h3><${Convite} t=${t} />`}<div class="acoes"><button class="bt fraco" onClick=${() => abre('criar')}>Criar outra</button><button class="bt fraco" onClick=${() => abre('entrar')}>Tenho um código</button></div>
    ${t && html`<button class="link perigo" onClick=${() => setSai(t)}>Sair de ${t.nome}</button>`}
    ${sai && html`<${Confirma} titulo=${`Sair de ${sai.nome}?`} texto="A turma deixa de ver seus pontos. Para voltar, é só usar o código de novo." acao="Sair da turma" fechar=${() => setSai(null)} fazer=${async () => { try { await N.sairTurma(sai.id); fechar(); } catch (e) { aviso(e.message); } }} />`}<//>`;
}
