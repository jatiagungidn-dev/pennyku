import { AppError } from "../../errors/AppError.js";
import { budgetRepository } from "./budget.repository.js";
import { createBudgetSchema, budgetPeriodSchema } from "./budget.schema.js";

export const budgetService = {
  async getAll(userId: string, query: unknown) {
    const parsed = budgetPeriodSchema.safeParse(query);

    if (!parsed.success) {
      throw new AppError("Invalid budget period", 400, true, {
        detail: parsed.error.issues,
      });
    }

    const { month, year } = parsed.data;

    return budgetRepository.findAll(userId, month, year);
  },

  async create(userId: string, input: unknown) {
    const parsed = createBudgetSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError("Invalid budget data", 400, true, {
        detail: parsed.error.issues,
      });
    }

    const data = parsed.data;

    const category = await budgetRepository.findAccessibleExpenseCategory(
      data.category_id,
      userId,
    );

    if (!category) {
      throw new AppError(
        "Category not found or is not accessible expense category",
        404,
      );
    }

    const existingBudget = await budgetRepository.findExistingBudget(
      userId,
      data.category_id,
      data.month,
      data.year,
    );

    if (existingBudget) {
      throw new AppError(
        "Budget already exists for this category and period",
        409,
      );
    }

    let budget;

    try {
      budget = await budgetRepository.create(userId, data);
    } catch (err) {
      if (
        typeof err === "object" &&
        err !== null &&
        "code" in err &&
        err.code === "23505"
      ) {
        throw new AppError(
          "Budget already exists for this category and period",
          409,
        );
      }

      throw err;
    }

    if (!budget) {
      throw new AppError("Failed to create budget", 500);
    }

    return budget;
  },
};
