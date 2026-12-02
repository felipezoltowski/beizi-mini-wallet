import express from 'express';
import type { Db } from './db/connection';
import { errorHandler } from './shared/errors';
import { transfersRouter } from './modules/transfers/transfers.routes';

// Recebe o banco por parâmetro para facilitar os testes (ex.: banco ':memory:').
export function createApp(db: Db) {
  const app = express();

  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(transfersRouter(db));

  // Deve ser o último middleware registrado.
  app.use(errorHandler);

  return app;
}
