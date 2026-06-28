// Handler serverless da Vercel: reutiliza o mesmo app Express (server.ts),
// então todas as rotas /api/* funcionam sem duplicação de lógica.
import app from "./server.js";

export default app;
