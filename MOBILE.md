# Instalação no celular (PWA)

O app é um **PWA** (Progressive Web App): instala na tela inicial do celular,
abre em tela cheia com ícone próprio e mantém **todas as funções** — porque
continua falando com o mesmo backend (`server.ts`) por chamadas `/api/*` de
mesma origem. Nada da API muda.

## Pré-requisito: o backend precisa estar hospedado em HTTPS

O celular não roda o Express nem guarda a chave da IA. As funções de IA
(`/api/scrape`, `/api/generate-question`, `/api/agent-search`) e o banco
(`/api/database`) só funcionam contra um servidor hospedado e acessível.

Build e start de produção (já existem no `package.json`):

```bash
npm run build      # gera dist/ (SPA + assets PWA + dist/server.cjs)
npm start          # NODE_ENV=production node dist/server.cjs  (porta 3001)
```

Para publicar, qualquer host Node com **HTTPS** serve (Render, Railway, Fly.io,
VPS). Defina as variáveis de ambiente do `.env` (`GEMINI_API_KEY` ou
`LLM_PROVIDER`+`LLM_API_KEY`, etc.) no painel do host e exponha a porta 3001.

> **Persistência do `database.json`:** o backend **grava** neste arquivo quando
> a IA acrescenta conteúdo (`writeDatabase` em `server.ts`). Em hosts de
> filesystem efêmero (Cloud Run, free tiers serverless) essas adições se perdem
> a cada restart — o `database.json` versionado continua sendo servido normal,
> só as adições da IA não sobrevivem ao reinício. Para mantê-las, use um host
> com **disco persistente** montado na pasta do projeto (volume no Render/
> Railway/Fly) ou troque a persistência por um banco. Não é exigido para
> instalar/usar — é só para guardar o que a IA gera entre reinícios.

## Deploy na Vercel (mesma origem, grátis)

Já vem configurado (`vercel.json` + `api/index.ts`). O frontend é servido
estático e o Express vira **função serverless** em `/api/*` — mesma origem, então
o PWA instalado mantém todas as chamadas funcionando.

1. Suba o repositório no GitHub e importe em vercel.com (ou rode `vercel` na CLI).
2. Em **Settings → Environment Variables**, defina as chaves do `.env`
   (`GEMINI_API_KEY` ou `LLM_PROVIDER`+`LLM_API_KEY`+`LLM_MODEL`).
3. Deploy. A URL `https://...vercel.app` já é instalável no celular.

O que muda no código para rodar serverless (sem perder função):
- `server.ts` exporta o `app` e só abre porta fora da Vercel (`api/index.ts` o usa
  como handler).
- `vercel.json` empacota `src/data/database.json` na função (`includeFiles`),
  senão o `GET /api/database` viria vazio.

> ⚠️ **Persistência na Vercel:** o filesystem da função é **read-only e efêmero**.
> As quatro funções operam normalmente (o `/api/scrape` devolve o conteúdo gerado
> pela IA na própria resposta — `writeDatabase` agora ignora a falha de escrita em
> vez de derrubar o endpoint), mas as adições da IA **não persistem entre
> requisições**. Para guardá-las, troque o `database.json` por um datastore
> (Vercel KV, Postgres ou Neon) — esse é o único ponto que a Vercel não cobre
> sozinha. Se persistência em arquivo for essencial, prefira Render/Railway/Fly
> com disco (seção acima).

## Como o usuário instala (depois de hospedado)

- **Android (Chrome):** abra a URL → menu ⋮ → "Instalar app" / "Adicionar à
  tela inicial". Aparece o ícone e abre em tela cheia.
- **iOS (Safari):** abra a URL → botão Compartilhar → "Adicionar à Tela de
  Início".

## O que foi adicionado para o empacotamento

- `public/manifest.webmanifest` — nome, ícones, tela cheia, cor do tema.
- `public/sw.js` — service worker: cacheia o app-shell (abre offline o que já
  foi carregado); **`/api/*` nunca é cacheado** (IA/banco são sempre rede).
- `public/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`,
  `apple-touch-icon.png` — ícones (bandeira ES + monograma CE).
- `index.html` — `<link rel="manifest">`, `theme-color`, ícones/meta iOS.
- `src/main.tsx` — registra o service worker só em produção.

> Offline: o app abre sem rede, mas os recursos de IA precisam de conexão
> (dependem do backend). Isso é esperado — não é perda de função, é a natureza
> de recursos que exigem servidor.
