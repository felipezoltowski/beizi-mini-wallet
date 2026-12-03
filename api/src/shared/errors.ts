import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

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

function isMalformedJsonError(err: unknown): boolean {
  return err instanceof SyntaxError
    && 'status' in err
    && err.status === 400
    && 'type' in err
    && err.type === 'entity.parse.failed';
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
    return;
  }

  if(err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request',
        details: err.issues
      }
    })
    return;
  }

  if (isMalformedJsonError(err)) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Malformed JSON body',
      },
    });
    return;
  }

  // RN-09: não vazar detalhes internos nem logar dados pessoais.
  console.error(err instanceof Error ? err.message : 'erro desconhecido');
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Erro interno' } });
};
