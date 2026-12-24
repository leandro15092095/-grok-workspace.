# Publicar no GitHub e na Vercel

Este projeto usa Vite + TanStack Start + Nitro com saída de servidor para Vercel. **Não publique como site estático no GitHub Pages.** O GitHub guarda o código e executa a verificação; a Vercel hospeda o aplicativo.

## 1. Subir o projeto ao GitHub

1. Extraia o ZIP no computador ou celular.
2. No GitHub, crie um repositório vazio (por exemplo `grok-workspace`). Não marque para criar README, licença ou `.gitignore`.
3. Envie o conteúdo desta pasta para a raiz do repositório. A pasta `.github/workflows` precisa ser enviada também.
4. Confira se `package.json`, `package-lock.json`, `vite.config.ts`, `src/` e `server/` aparecem na raiz.
5. Aguarde a aba **Actions**. O workflow instala as dependências, verifica os tipos e executa a compilação.

## 2. Importar na Vercel

1. Entre em https://vercel.com/ e escolha **Continue with GitHub**.
2. Autorize a Vercel a acessar o repositório.
3. Clique em **Add New → Project** e importe `grok-workspace`.
4. Mantenha o framework detectado automaticamente ou selecione **Other** se necessário.
5. Use estas configurações:
   - Install Command: `npm install --omit=dev --no-audit --no-fund`
   - Build Command: `npm run build`
   - Output Directory: deixe em branco (Nitro controla a saída do servidor).
   - Node.js: 22.x
6. Clique em **Deploy**. A Vercel cria um endereço `*.vercel.app`.

## 3. Variáveis de ambiente

O projeto vem com autenticação desativada (`VITE_AUTH_ENABLED=false`) e banco PGlite local/em memória como fallback. Para o primeiro deploy de teste, não adicione `DATABASE_URL`, `GROK_PROJECT_ID`, `GROK_GATE_ORIGIN` ou tokens Grok. A ausência de `DATABASE_URL` faz a migração externa ser ignorada; o banco PGlite não é persistente e pode reiniciar com instâncias serverless.

Se o app precisar guardar dados permanentemente ou de login, isso exige configurar um PostgreSQL gerenciado (por exemplo Neon) e ativar/ajustar autenticação com um provedor compatível. Não basta adicionar uma URL de banco: o código contém uma proteção que rejeita `DATABASE_URL` quando `VITE_AUTH_ENABLED=false`. Não ative login às cegas.

As variáveis `GROK_PROJECT_ID`, `GROK_GATE_ORIGIN`, `GROK_CONNECTORS_URL` e `GROK_CONNECTOR_ACCESS_TOKEN` são injetadas pelo ambiente Grok em que o projeto foi criado. Uma implantação independente na Vercel não recebe esses valores automaticamente; recursos que dependam dos conectores/identidade Grok podem não funcionar até serem substituídos por integrações próprias.

## 4. Atualizações

Depois de conectar GitHub à Vercel, cada `push` na branch principal dispara uma nova implantação automaticamente. Pull requests geram previews, conforme as configurações do projeto na Vercel.

## 5. Se o deploy falhar

- Abra **Vercel → Project → Deployments → (deploy com erro) → Build Logs**.
- Confira se Node.js está em 22.x.
- Confirme que `package-lock.json` está na raiz e foi enviado.
- Envie o log completo do erro para diagnóstico. Não compartilhe tokens, senhas ou URLs de banco com credenciais.
