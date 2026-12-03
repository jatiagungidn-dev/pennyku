import z from "zod";

export const createBudgetSchema = z.object({
  category_id: z.uuid(),
  amount: z.coerce
    .number()
    .int("Budget amount must be a whole integer")
    .positive("Budget amount must be greater than zero")
    .max(99_999_999_999_999),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000),
});

export const updateBudgetSchema = z.object({
  amount: z.coerce
    .number()
    .int("Budget amount must be a whole integer")
    .positive("Budget amount must be greater than zero")
    .max(99_999_999_999_999),
});

const now = new Date();

export const budgetPeriodSchema = z.object({
  month: z.coerce
    .number()
    .int()
    .min(1)
    .max(12)
    .default(now.getMonth() + 1),
  year: z.coerce.number().int().min(2000).default(now.getFullYear()),
});

export type createBudgetInput = z.infer<typeof createBudgetSchema>;
export type updateBudgetInput = z.infer<typeof updateBudgetSchema>;
export type budgetPeriodInput = z.infer<typeof budgetPeriodSchema>;
