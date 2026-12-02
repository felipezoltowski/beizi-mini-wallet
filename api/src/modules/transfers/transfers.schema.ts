import { z } from 'zod';

// TODO(SPEC §5, RN-01..RN-03): definir as regras de validação do corpo de POST /transfers.
export const createTransferSchema = z.object({
  // fromAccountId: ...
  // toAccountId: ...
  // amountCents: ...
});

export type CreateTransferBody = z.infer<typeof createTransferSchema>;
