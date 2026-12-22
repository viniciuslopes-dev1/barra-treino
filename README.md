# Barra: treino e dieta

App web instalável (PWA) para montar ficha, registrar treino, controlar dieta e acompanhar o peso, com coach de IA. Site estático, sem servidor e sem etapa de build: publique a pasta como está em qualquer hospedagem com HTTPS.

- `js/calc.js` e `js/insights.js`: contas e conclusões, sem tela. Testes: `npm test`.
- `js/store.js`: dados no aparelho (IndexedDB) e backup.
- `js/coach.js`: IA. A chave da API fica só no aparelho de quem usa.
- `js/telas/`: uma tela por arquivo.

Depois de mudar qualquer arquivo, rode `node tools/build-sw.mjs`. Ele atualiza a lista e a versão do modo offline.

## Créditos

- Fotos e músculos dos exercícios: [free-exercise-db](https://github.com/yuhonas/free-exercise-db), domínio público (Unlicense).
- Alimentos: TACO (NEPA/Unicamp), em JSON por [tabela_taco](https://github.com/marcelosanto/tabela_taco), MIT, © 2023 Marcelo Santos.
- [Preact](https://github.com/preactjs/preact) e [htm](https://github.com/developit/htm), [SDK da Anthropic](https://github.com/anthropics/anthropic-sdk-typescript), fonte [Archivo](https://github.com/Omnibus-Type/Archivo) (OFL).
