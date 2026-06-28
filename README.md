<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.
https://ai.studio/apps/60f48b53-0d84-4998-a67e-218a0bdad8d1

## Run Locally

**Pré-requisitos:** Node.js

1. Instale as dependências:
   ```
   npm install
   ```

2. Configure o arquivo de variáveis de ambiente copiando o exemplo:
   ```
   cp .env.example .env
   ```
   Em seguida, edite `.env` e preencha `GEMINI_API_KEY` com sua chave do
   Google AI Studio. O backend carrega `.env` (não `.env.local`) via
   `dotenv.config()` em `server.ts`.

3. (Opcional) Selecione um provedor de LLM diferente do padrão (Gemini):

   | Variável        | Descrição                                                  |
   |-----------------|------------------------------------------------------------|
   | `LLM_PROVIDER`  | Provedor: `gemini` (padrão) \| `anthropic` \| `openai` \| `openrouter` \| `nvidia` \| `groq` \| `deepseek` \| `together` \| `mistral` \| `xai` |
   | `LLM_API_KEY`   | Chave do provedor escolhido                                |
   | `LLM_MODEL`     | Modelo (opcional; cada provedor tem um default)            |
   | `LLM_BASE_URL`  | URL base (somente para provedores OpenAI-compatíveis não listados) |
   | `LLM_NO_JSON_FORMAT` | Defina como `1` se o provedor rejeitar `response_format: json_object` |

   Consulte `.env.example` para exemplos de cada variável.

4. Inicie o servidor de desenvolvimento:
   ```
   npm run dev
   ```

## Scripts disponíveis

| Comando         | Descrição                                      |
|-----------------|------------------------------------------------|
| `npm run dev`   | Inicia o servidor de desenvolvimento (porta 3001) |
| `npm run build` | Gera bundle de produção em `dist/`             |
| `npm start`     | Inicia o servidor a partir do bundle compilado |
| `npm test`      | Roda os testes assert-based (tsx)              |
| `npm run lint`  | Verifica tipos TypeScript sem emitir arquivos  |
