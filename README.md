# Barra: treino e dieta

App web instalável (PWA) para montar ficha, registrar treino, controlar dieta e acompanhar o peso, com coach de IA. Site estático, sem servidor e sem etapa de build: publique a pasta como está em qualquer hospedagem com HTTPS.

- `js/calc.js` e `js/insights.js`: contas e conclusões, sem tela. Testes: `npm test`.
- `js/store.js`: dados no aparelho (IndexedDB) e backup.
- `js/coach.js`: IA. A chave da API fica só no aparelho de quem usa.
- `js/nomes.js`: nomes e figuras de comida, lista de compras.
- `js/barras.js`: código de barras pela câmera e consulta ao Open Food Facts.
- `js/telas/`: uma tela por arquivo.

## O que faz

- Treino: fichas com bi-set, aquecimento, drop-set e falha, carga sugerida, descanso, anilhas, semana leve, mapa dos músculos.
- Dieta: diário, 627 alimentos (TACO e alguns extras), código de barras, foto ou rótulo pela IA, cardápio da semana e lista de compras.
- Evolução: tendência do peso, gasto real, medidas, fotos, força por exercício e conclusões da semana.
- IA (Claude, com a chave de quem usa): propõe ficha, refeição, cardápio e metas. Nada é gravado sem confirmar.
- Lembretes por arquivo de calendário e backup em JSON.

Depois de mudar qualquer arquivo, rode `node tools/build-sw.mjs`. Ele atualiza a lista e a versão do modo offline.

## Créditos

- Fotos e músculos dos exercícios: [free-exercise-db](https://github.com/yuhonas/free-exercise-db), domínio público (Unlicense).
- Alimentos: TACO (NEPA/Unicamp), em JSON por [tabela_taco](https://github.com/marcelosanto/tabela_taco), MIT, © 2023 Marcelo Santos.
- [Preact](https://github.com/preactjs/preact) e [htm](https://github.com/developit/htm), [SDK da Anthropic](https://github.com/anthropics/anthropic-sdk-typescript).
- Ícones: [Phosphor](https://github.com/phosphor-icons/core) (MIT). Comidas: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT, Microsoft).
- Desenho do corpo: [body-highlighter](https://github.com/lahaxearnaud/body-highlighter) (MIT).
- Leitura de código: [ZXing](https://github.com/zxing-js/library) (Apache-2.0). Produtos: [Open Food Facts](https://world.openfoodfacts.org) (ODbL).
