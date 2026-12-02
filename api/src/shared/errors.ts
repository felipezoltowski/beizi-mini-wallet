import type { ErrorRequestHandler } from 'express';

// Erro de negócio/validação com status HTTP e código estável (SPEC §6.5).
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

// Usado nos stubs do skeleton. Remova conforme for implementando.
export class NotImplementedError extends AppError {
  constructor(what: string) {
    super(501, 'NOT_IMPLEMENTED', `${what} ainda não foi implementado`);
  }
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // TODO(SPEC §6.5): tratar ZodError (400 VALIDATION_ERROR) e JSON malformado (400)
  if (err instanceof AppError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
    return;
  }

  // RN-09: não vazar detalhes internos nem logar dados pessoais.
  console.error(err instanceof Error ? err.message : 'erro desconhecido');
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Erro interno' } });
};
