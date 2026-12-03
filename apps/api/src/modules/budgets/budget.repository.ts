import { PoolClient } from "pg";
import { pool } from "../../config/db.js";

export const budgetRepository = {
  async findAccessibleExpenseCategory(categoryId: string, userId: string) {
    const result = await pool.query(
      `
            SELECT id
            FROM categories
            WHERE id = $1 AND type = 'expense' AND (user_id IS NULL OR user_id = $2)
        `,
      [categoryId, userId],
    );

    return result.rows[0] ?? null;
  },

  async findAll(userId: string, month: number, year: number) {
    const result = await pool.query(
      `
        SELECT
            b.id,
            b.category_id,
            c.name AS category_name,
            c.icon AS category_icon,
            c.color AS category_color,
            b.amount,
            COALESCE(SUM(t.amount), 0)::text AS spent,
            (b.amount - COALESCE(SUM(t.amount), 0))::text AS remaining,
            b.month,
            b.year,
            b.created_at,
            b.updated_at
        FROM budgets b
        JOIN categories c ON c.id = b.category_id
        LEFT JOIN transactions t 
            ON t.category_id = b.category_id
            AND t.type = 'expense'
            AND t.transaction_date >= make_date(b.year, b.month, 1)
            AND t.transaction_date < (
                make_date(b.year, b.month, 1) + INTERVAL '1 month'
            )
            AND EXISTS (
                SELECT 1
                FROM wallets w
                WHERE w.id = t.wallet_id AND w.user_id = b.user_id
            )
        WHERE b.user_id = $1 AND b.month = $2 AND b.year = $3
        GROUP BY 
            b.id,
            b.category_id,
            c.name,
            c.icon,
            c.color,
            b.amount,
            b.month,
            b.year,
            b.created_at,
            b.updated_at
        ORDER BY c.name
    `,
      [userId, month, year],
    );

    return result.rows;
  },

  async create(
    userId: string,
    data: { category_id: string; amount: number; month: number; year: number },
  ) {
    const result = await pool.query(
      `
        INSERT INTO budgets
            (user_id, category_id, amount, month, year)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING
            id, category_id, amount, month, year, created_at, updated_at
    `,
      [userId, data.category_id, data.amount, data.month, data.year],
    );

    return result.rows[0] ?? null;
  },

  async findOwnedBudget(client: PoolClient, budgetId: string, userId: string) {
    const result = await client.query(
      `
        SELECT 
            id, category_id, amount, month, year
        FROM budgets
        WHERE id = $1 AND user_id = $2
        FOR UPDATE
    `,
      [budgetId, userId],
    );

    return result.rows[0] ?? null;
  },

  async findExistingBudget(
    userId: string,
    categoryId: string,
    month: number,
    year: number,
  ) {
    const result = await pool.query(
      `
        SELECT id
        FROM budgets
        WHERE user_id = $1
            AND category_id = $2
            AND month = $3
            AND year = $4
        LIMIT 1
    `,
      [userId, categoryId, month, year],
    );

    return result.rows[0] ?? null;
  },
};
