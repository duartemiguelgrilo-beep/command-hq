# Command HQ — Backend

Backend proxy seguro para o dashboard de Crypto & Forex com agentes IA.

## Estrutura

```
command-hq-backend/
├── server.js          ← servidor Express (proxy API)
├── public/
│   └── index.html     ← frontend do dashboard
├── .env.example       ← template de variáveis
├── .gitignore
└── package.json
```

## Como correr localmente

```bash
# 1. Instala dependências
npm install

# 2. Cria o ficheiro .env
cp .env.example .env

# 3. Edita .env e cola a tua API key da Anthropic
# ANTHROPIC_API_KEY=sk-ant-api03-...

# 4. Arranca o servidor
npm start

# 5. Abre o browser em http://localhost:3001
```

## Deploy no Render (gratuito)

1. Vai a **render.com** e cria conta
2. Clica em **"New Web Service"**
3. Liga ao teu repositório GitHub (ou faz upload da pasta)
4. Configuração:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment:** Node
5. Em **"Environment Variables"**, adiciona:
   - `ANTHROPIC_API_KEY` = a tua chave de `console.anthropic.com`
6. Clica **Deploy** — link público gerado automaticamente

## Deploy no Railway

```bash
# Instala Railway CLI
npm install -g @railway/cli

# Login e deploy
railway login
railway init
railway up

# Adiciona a variável de ambiente no painel Railway
# ANTHROPIC_API_KEY = sk-ant-api03-...
```

## Deploy no Fly.io

```bash
# Instala flyctl
curl -L https://fly.io/install.sh | sh

# Deploy
fly launch
fly secrets set ANTHROPIC_API_KEY=sk-ant-api03-...
fly deploy
```

## Obter a API Key da Anthropic

1. Vai a **console.anthropic.com**
2. Faz login (ou cria conta)
3. Vai a **API Keys → Create Key**
4. Copia a chave (começa com `sk-ant-api03-...`)
5. Cola no `.env` ou nas variáveis de ambiente da plataforma

## Segurança

- A API key **nunca é exposta no browser** — fica só no servidor
- Rate limiting: máx 30 pedidos/minuto por IP
- Validação do payload antes de chamar a Anthropic
- CORS configurável via `FRONTEND_URL` no `.env`
