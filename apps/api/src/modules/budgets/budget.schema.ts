import z from "zod";

export const createBudgetSchema = z.object({
  category_id: z.uuid(),
  amount: z.coerce
    .number()
    .int("Budget amount must be a whole integer")
    .positive("Budget amount must be greater than zero")
    .max(99_999_999_999_999),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000).max(32767),
});

export const updateBudgetSchema = z.object({
  amount: z.coerce
    .number()
    .int("Budget amount must be a whole integer")
    .positive("Budget amount must be greater than zero")
    .max(99_999_999_999_999),
});

export const budgetPeriodSchema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000).max(32767),
});

export type CreateBudgetInput = z.infer<typeof createBudgetSchema>;
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;
export type BudgetPeriodInput = z.infer<typeof budgetPeriodSchema>;
