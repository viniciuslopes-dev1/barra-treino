# Barra: treino e dieta

App web instalável (PWA) para montar ficha, registrar treino, controlar dieta e acompanhar o peso, com coach de IA. Site estático e sem etapa de build: publique a pasta como está em qualquer hospedagem com HTTPS. Conta e duelo usam um projeto no Supabase; sem conta, nada sai do aparelho.

- `js/calc.js` e `js/insights.js`: contas e conclusões, sem tela. Testes: `npm test`.
- `js/store.js`: dados no aparelho (IndexedDB) e backup.
- `js/coach.js`: IA e suas ferramentas. `js/gemini.js`: a opção grátis. A chave fica só no aparelho de quem usa.
- `js/nomes.js`: nomes e figuras de comida, lista de compras.
- `js/barras.js`: código de barras pela câmera e consulta ao Open Food Facts.
- `js/pontos.js`: pontos do dia e foguinho. `js/niveis.js`: nível de força por músculo.
- `js/conta.js`: conta, turmas e cópia dos dados no Supabase. O banco está em `supabase/`.
- `js/telas/`: uma tela por arquivo.

## Publicar no GitHub Pages

1. Em Settings, General, Change visibility, deixe o repositório público (no plano grátis o Pages só funciona assim).
2. Em Settings, Pages, escolha Deploy from a branch, `main` e `/ (root)`.
3. No iPhone, abra o endereço no Safari e use Compartilhar, Adicionar à Tela de Início.

O arquivo `.nojekyll` faz o Pages entregar a pasta como está. A chave da IA nunca entra no repositório: cada pessoa cola a sua no app, em Perfil, IA. A chave do Supabase em `js/conta.js` é a pública; quem protege os dados são as regras em `supabase/migrations`.

## O que faz

- Treino: fichas com bi-set, aquecimento, drop-set e falha, carga sugerida, descanso, anilhas, semana leve, mapa dos músculos.
- Dieta: diário, 627 alimentos (TACO e alguns extras), código de barras, foto ou rótulo pela IA, cardápio da semana e lista de compras.
- Evolução: tendência do peso, gasto real, medidas, fotos, força por exercício e conclusões da semana.
- IA (Gemini no plano grátis ou Claude pago, com a chave de quem usa): propõe ficha, refeição, cardápio e metas. Nada é gravado sem confirmar.
- Duelo: até 100 pontos por dia, semana de segunda a domingo, foguinho de dias seguidos com escudos, turmas de até 10 pessoas com código de convite. Comer menos que a meta não dá ponto.
- Boneco: nove níveis por músculo, de Frango a Lenda, pela melhor marca em relação ao peso do corpo. As referências são aproximações.
- Lembretes por arquivo de calendário e backup em JSON.

## Identidade

A marca é a barra carregada. O símbolo é um B feito de uma barra em pé com duas anilhas (`Simbolo`, em `js/barra.js`).

- **Barra:** uma barra de aço atravessa cada tela e cada valor é uma anilha nela. Em Hoje são os dias da semana, em Treino as últimas 8 semanas, em Dieta as refeições, no Duelo a gangorra e em Evolução os 9 níveis.
- **Cores:** amarelo `#FFC60A`, vermelho `#D8231F`, tinta `#16181A` e branco. Verde `#1E8A4C` e azul `#2259C7` só aparecem como cor de anilha, para separar refeições.
- **Letra:** Anybody. Larga e pesada em títulos, estreita em dados, sempre reta. Texto corrido usa a letra do sistema.
- **Forma:** blocos inteiros de cor, sem cartões arredondados. A linha grossa entre as seções é a própria barra.
- **Movimento:** a anilha desliza e encaixa. Quem pede menos movimento no aparelho não vê a animação.
- **Foguinho:** o mascote (`js/foguinho.js`) mostra a sequência de dias e não vira enfeite. As medalhas de nível são anilhas (`js/placa.js`).

## O que a turma vê

Nome, pontos do dia, se treinou, foguinho e nota por músculo. Peso, medidas, fotos e comida não vão para o placar. A cópia dos dados na conta é opcional, sem fotos, e só o dono lê.

Depois de mudar qualquer arquivo, rode `node tools/build-sw.mjs`. Ele atualiza a lista e a versão do modo offline.

## Créditos

- Fotos e músculos dos exercícios: [free-exercise-db](https://github.com/yuhonas/free-exercise-db), domínio público (Unlicense).
- Alimentos: TACO (NEPA/Unicamp), em JSON por [tabela_taco](https://github.com/marcelosanto/tabela_taco), MIT, © 2023 Marcelo Santos.
- [Preact](https://github.com/preactjs/preact) e [htm](https://github.com/developit/htm), [SDK da Anthropic](https://github.com/anthropics/anthropic-sdk-typescript).
- Ícones: [Phosphor](https://github.com/phosphor-icons/core) (MIT). Comidas: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT, Microsoft).
- Desenho do corpo: js-rich-body-highlighter (MIT, licença em `vendor/LICENCAS.md`), com cores e ajustes próprios.
- Letra: [Anybody](https://github.com/Etcetera-Type-Co/Anybody), The Anybody Project Authors (SIL OFL 1.1).
- Curva de mola da animação: [Open Props](https://github.com/argyleink/open-props) (MIT), ideia de `--ease-spring`, com valores próprios.
- [supabase-js](https://github.com/supabase/supabase-js) (MIT).
- Leitura de código: [ZXing](https://github.com/zxing-js/library) (Apache-2.0). Produtos: [Open Food Facts](https://world.openfoodfacts.org) (ODbL).
