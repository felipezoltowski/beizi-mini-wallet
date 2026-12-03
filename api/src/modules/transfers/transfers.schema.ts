import { z } from 'zod';

// TODO(SPEC §5, RN-01..RN-03): definir as regras de validação do corpo de POST /transfers.
export const createTransferSchema = z.object({
  fromAccountId: z.number().int().positive(),
  toAccountId: z.number().int().positive(),
  amountCents: z.number().int().positive().refine(Number.isSafeInteger, 'amountCents must be a safe integer'),
});

export type CreateTransferBody = z.infer<typeof createTransferSchema>;
