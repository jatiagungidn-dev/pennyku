import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import request from "supertest";

import { createApp } from "../app.js";
import { pool } from "../config/db.js";
import { TEST_USER_ID, OTHER_USER_ID, testAuth } from "./test-auth.js";

const app = createApp(testAuth);

async function cleanUpTestData() {
  const userIds = [TEST_USER_ID, OTHER_USER_ID];

  await pool.query(
    `
    DELETE FROM budgets
    WHERE user_id = ANY($1::uuid[])
  `,
    [userIds],
  );

  await pool.query(
    `
    DELETE FROM idempotency_keys
    WHERE user_id = ANY($1::uuid[])
  `,
    [userIds],
  );

  await pool.query(
    `
    DELETE FROM transactions
    WHERE wallet_id IN (
      SELECT id FROM wallets WHERE user_id = ANY($1::uuid[])
    )
  `,
    [userIds],
  );

  await pool.query(
    `
    DELETE FROM wallets
    WHERE user_id = ANY($1::uuid[])
  `,
    [userIds],
  );
}

async function getDefaultCategoryId(type: "income" | "expense") {
  const result = await pool.query(
    `
    SELECT id
    FROM categories
    WHERE user_id IS NULL AND type = $1
    LIMIT 1
  `,
    [type],
  );

  if (!result.rows[0]?.id) {
    throw new Error(`No default ${type} category found`);
  }

  return result.rows[0].id as string;
}

beforeAll(async () => {
  const result = await pool.query(
    `
    SELECT id
    FROM neon_auth."user"
    WHERE id = $1
  `,
    [TEST_USER_ID],
  );

  if (!result.rowCount) {
    throw new Error("Test user does not exist");
  }
});

beforeEach(async () => {
  await cleanUpTestData();
});

afterAll(async () => {
  try {
    await cleanUpTestData();
  } finally {
    await pool.end();
  }
});

describe("GET /api/budgets", () => {
  it("should return budgets with spent and remaining for the requested period", async () => {
    const expenseCategoryId = await getDefaultCategoryId("expense");

    const walletResponse = await request(app).post("/api/wallets").send({
      name: "Budget Test Wallet",
      type: "cash",
      initial_balance: 500000,
    });
    expect(walletResponse.status).toBe(201);
    const walletId = walletResponse.body.data.id as string;

    const createBudgetResponse = await request(app).post("/api/budgets").send({
      category_id: expenseCategoryId,
      amount: 200000,
      month: 5,
      year: 2026,
    });
    expect(createBudgetResponse.status).toBe(201);

    const txResponse = await request(app)
      .post("/api/transactions")
      .set("Idempotency-Key", "budget-test-tx-1")
      .send({
        wallet_id: walletId,
        category_id: expenseCategoryId,
        type: "expense",
        amount: 75000,
        description: "Groceries",
        transaction_date: "2026-05-10",
      });
    expect(txResponse.status).toBe(201);

    const response = await request(app)
      .get("/api/budgets")
      .query({ month: 5, year: 2026 });

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.data[0]).toMatchObject({
      category_id: expenseCategoryId,
      amount: "200000.00",
      spent: "75000.00",
      remaining: "125000.00",
      month: 5,
      year: 2026,
    });
  });

  it("should reject invalid budget period query parameters", async () => {
    const response = await request(app)
      .get("/api/budgets")
      .query({ month: 13, year: 2026 });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid budget period");
    expect(Array.isArray(response.body.detail)).toBe(true);
  });
});

describe("POST /api/budgets", () => {
  it("should create a budget successfully", async () => {
    const expenseCategoryId = await getDefaultCategoryId("expense");

    const response = await request(app).post("/api/budgets").send({
      category_id: expenseCategoryId,
      amount: 300000,
      month: 6,
      year: 2026,
    });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      category_id: expenseCategoryId,
      amount: "300000.00",
      month: 6,
      year: 2026,
    });
  });

  it("should return 409 when creating a duplicate budget for the same category and period", async () => {
    const expenseCategoryId = await getDefaultCategoryId("expense");
    const payload = {
      category_id: expenseCategoryId,
      amount: 300000,
      month: 6,
      year: 2026,
    };

    const first = await request(app).post("/api/budgets").send(payload);
    expect(first.status).toBe(201);

    const duplicate = await request(app).post("/api/budgets").send(payload);
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error).toBe(
      "Budget already exists for this category and period",
    );
  });

  it("should reject invalid budget data with validation details", async () => {
    const response = await request(app).post("/api/budgets").send({
      category_id: "not-a-uuid",
      amount: -100,
      month: 0,
      year: 1999,
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid budget data");
    expect(Array.isArray(response.body.detail)).toBe(true);
  });

  it("should return 404 when category is not an accessible expense category", async () => {
    const incomeCategoryId = await getDefaultCategoryId("income");

    const response = await request(app).post("/api/budgets").send({
      category_id: incomeCategoryId,
      amount: 100000,
      month: 6,
      year: 2026,
    });

    expect(response.status).toBe(404);
    expect(response.body.error).toBe(
      "Category not found or is not accessible expense category",
    );
  });
});
