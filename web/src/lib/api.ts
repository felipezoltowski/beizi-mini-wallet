import type { Account, CreateTransferInput, Statement, Transfer } from '../types';

// Base da API. O Vite faz proxy de /api/* para http://localhost:3001/*.
export const API_BASE = '/api';

interface ApiErrorBody {
  error?: {
    code?: unknown;
    message?: unknown;
  };
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function readResponse<T>(response: Response): Promise<T> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error('The API returned an invalid JSON response');
  }

  if (!response.ok) {
    const errorBody = body as ApiErrorBody;
    const code = typeof errorBody?.error?.code === 'string'
      ? errorBody.error.code
      : 'API_ERROR';
    const message = typeof errorBody?.error?.message === 'string'
      ? errorBody.error.message
      : 'The request failed';

    throw new ApiError(response.status, code, message);
  }

  return body as T;
}

export async function getAccounts(): Promise<Account[]> {
  const response = await fetch(`${API_BASE}/accounts`);
  return readResponse<Account[]>(response);
}

export async function createTransfer(input: CreateTransferInput, idempotencyKey: string): Promise<Transfer> {
  if (idempotencyKey.trim().length === 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Idempotency-Key is required');
  }

  const response = await fetch(`${API_BASE}/transfers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(input),
  });

  return readResponse<Transfer>(response);
}

export async function getStatement(accountId: number): Promise<Statement> {
  if (!Number.isSafeInteger(accountId) || accountId <= 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'accountId must be a positive integer');
  }

  const response = await fetch(`${API_BASE}/accounts/${accountId}/statement`);
  return readResponse<Statement>(response);
}
