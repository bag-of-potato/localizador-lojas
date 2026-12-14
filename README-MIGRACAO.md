# Localizador de Lojas — estrutura de modernização

Esta estrutura inicia a migração para TypeScript + Vite + Vaadin Web Components, mantendo o projeto como site estático no GitHub Pages.

## Importante sobre o visual Material

O tema Material oficial do Vaadin foi removido no Vaadin 25. Esta implementação usa os componentes Vaadin com uma camada visual própria inspirada no Material Design. Isso preserva a intenção visual sem depender de um tema descontinuado.

## Aplicar ao repositório existente

1. Crie uma branch `refactor/vaadin-frontend` a partir de `main`.
2. Copie os arquivos desta estrutura para a raiz do repositório, substituindo `index.html`, `SW.js` e `manifest.json` somente nessa branch.
3. **Mantenha** o `lojas.json` e a pasta `assets/` que já existem na raiz. O `vite.config.ts` copia esses recursos para `dist/`.
4. No terminal, execute `npm install`.
5. Execute `npm run typecheck` e `npm run build`.
6. Teste localmente com `npm run dev`.
7. Configure GitHub Pages para usar **GitHub Actions** como source e valide o workflow.
8. Só depois de testar em celular e desktop, abra um Pull Request para `main`.

## Endereço e caminhos

O build usa `base: '/localizador-lojas/'`, preservando o caminho do Project Site:
`https://bag-of-potato.github.io/localizador-lojas/`

Não publique esta versão na branch `main` antes da validação. O workflow incluído está preparado para publicar a branch principal; o deploy de preview de uma branch deve ser configurado separadamente para não substituir a versão em produção.

## Funcionalidades iniciais

- Pesquisa por ID, nome de bairro e endereço.
- Filtro por cidade a partir das chaves de `lojas.json`.
- Busca das cinco lojas mais próximas com geolocalização e cálculo Haversine.
- Ações para copiar endereço e telefone.
- Links para Google Maps e Waze.
- Tema claro/escuro persistido.
- Service Worker com cache de app shell e dados para acesso offline após primeira visita.

## Próximos testes antes de produção

- Confirmar que todas as cidades existentes no `lojas.json` aparecem no seletor.
- Testar ID com zeros à esquerda.
- Testar pesquisas com e sem acentos.
- Testar permissões de localização negadas.
- Testar modo avião depois de abrir a aplicação ao menos uma vez.
- Testar atualização do Service Worker em instalações PWA existentes.
- Verificar os ícones e o manifesto em iOS e Android.
