import { Router } from 'express';
import type { Db } from '../../db/connection';
import { createTransfer, getStatement, listAccounts } from './transfers.service';
import { createTransferSchema } from './transfers.schema';
import { AppError } from '../../shared/errors';

export function transfersRouter(db: Db): Router {
  const router = Router();

  // TODO(SPEC §6.3)
  router.get('/accounts', (_req, res) => {
    res.json(listAccounts(db));
  });

  // TODO(SPEC §6.2): validar header Idempotency-Key e corpo (createTransferSchema),
  // chamar o service e mapear os status (201, replay, 400, 404, 409, 422).
  router.post('/transfers', (req, res) => {
    const idempotencyKey = req.header('Idempotency-Key') ?? '';
   
    const parsed = createTransferSchema.safeParse(req.body);

    if(!parsed.success) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Invalid transfer body',
        parsed.error.issues
      )
    }   
    const { transfer, replayed } = createTransfer(db, parsed.data, idempotencyKey);
    if(replayed) {
      res.setHeader('Idempotent-Replayed','true');
    }
    res.status(201).json(transfer);
  });

  // TODO(SPEC §6.4): validar o id da rota (número inteiro)
  router.get('/accounts/:id/statement', (req, res) => {
    res.json(getStatement(db, Number(req.params.id)));
  });

  return router;
}
