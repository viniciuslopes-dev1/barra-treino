# Barra: treino e dieta

App web instalável (PWA) para montar ficha, registrar treino, controlar dieta e acompanhar o peso, com coach de IA. Site estático e sem etapa de build: publique a pasta como está em qualquer hospedagem com HTTPS. Conta e duelo usam um projeto no Supabase; sem conta, nada sai do aparelho.

- `js/calc.js` e `js/insights.js`: contas e conclusões, sem tela. Testes: `npm test`.
- `js/store.js`: dados no aparelho (IndexedDB) e backup.
- `js/coach.js`: IA. A chave da API fica só no aparelho de quem usa.
- `js/nomes.js`: nomes e figuras de comida, lista de compras.
- `js/barras.js`: código de barras pela câmera e consulta ao Open Food Facts.
- `js/pontos.js`: pontos do dia e foguinho. `js/niveis.js`: nível de força por músculo.
- `js/conta.js`: conta, turmas e cópia dos dados no Supabase. O banco está em `supabase/`.
- `js/telas/`: uma tela por arquivo.

## O que faz

- Treino: fichas com bi-set, aquecimento, drop-set e falha, carga sugerida, descanso, anilhas, semana leve, mapa dos músculos.
- Dieta: diário, 627 alimentos (TACO e alguns extras), código de barras, foto ou rótulo pela IA, cardápio da semana e lista de compras.
- Evolução: tendência do peso, gasto real, medidas, fotos, força por exercício e conclusões da semana.
- IA (Claude, com a chave de quem usa): propõe ficha, refeição, cardápio e metas. Nada é gravado sem confirmar.
- Duelo: até 100 pontos por dia, semana de segunda a domingo, foguinho de dias seguidos com escudos, turmas de até 10 pessoas com código de convite. Comer menos que a meta não dá ponto.
- Boneco: nove níveis por músculo, de Frango a Lenda, pela melhor marca em relação ao peso do corpo. As referências são aproximações.
- Lembretes por arquivo de calendário e backup em JSON.

## Identidade

Letreiro pintado de academia de bairro: parede amarela `#FFC60A`, tinta `#16181A`, faixa vermelha `#D8231F`, títulos e números em Sansita Black Italic. O mascote é o Foguinho (`js/foguinho.js`). As medalhas são anilhas (`js/placa.js`).

## O que a turma vê

Nome, pontos do dia, se treinou, foguinho e nota por músculo. Peso, medidas, fotos e comida não vão para o placar. A cópia dos dados na conta é opcional, sem fotos, e só o dono lê.

Depois de mudar qualquer arquivo, rode `node tools/build-sw.mjs`. Ele atualiza a lista e a versão do modo offline.

## Créditos

- Fotos e músculos dos exercícios: [free-exercise-db](https://github.com/yuhonas/free-exercise-db), domínio público (Unlicense).
- Alimentos: TACO (NEPA/Unicamp), em JSON por [tabela_taco](https://github.com/marcelosanto/tabela_taco), MIT, © 2023 Marcelo Santos.
- [Preact](https://github.com/preactjs/preact) e [htm](https://github.com/developit/htm), [SDK da Anthropic](https://github.com/anthropics/anthropic-sdk-typescript).
- Ícones: [Phosphor](https://github.com/phosphor-icons/core) (MIT). Comidas: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT, Microsoft).
- Desenho do corpo: js-rich-body-highlighter (MIT, licença em `vendor/LICENCAS.md`), com cores e ajustes próprios.
- Letra: [Sansita](https://github.com/Omnibus-Type/Sansita), Omnibus-Type (SIL OFL 1.1).
- [supabase-js](https://github.com/supabase/supabase-js) (MIT).
- Leitura de código: [ZXing](https://github.com/zxing-js/library) (Apache-2.0). Produtos: [Open Food Facts](https://world.openfoodfacts.org) (ODbL).
