# Publicação no GitHub Pages

Este projeto foi preparado para gerar uma versão estática no GitHub Pages em:
`https://leandro15092095.github.io/-grok-workspace/`

## Ativar
1. Envie todos os arquivos deste pacote para a raiz do repositório `-grok-workspace`.
2. No GitHub, abra **Settings → Pages**.
3. Em **Build and deployment → Source**, selecione **GitHub Actions**.
4. Faça commit/push na branch `main` ou `master`; o workflow `.github/workflows/pages.yml` fará a compilação e publicação.
5. Acompanhe em **Actions** até o job ficar verde.

## Limitações importantes
GitHub Pages hospeda somente arquivos estáticos. Rotas/API de servidor, autenticação Better Auth, sessões, banco PGlite executado no servidor e handlers Nitro não funcionam no Pages. A tela principal do Game Booster é majoritariamente client-side e foi mantida, mas qualquer recurso que dependa desses serviços precisa de um backend hospedado separadamente.

O build de Pages usa `build:pages` para não executar migrações de banco durante a compilação estática.
