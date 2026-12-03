import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";

import { createApp } from "../app.js";
import { TEST_USER_ID, testAuth } from "./test-auth.js";
import { pool } from "../config/db.js";

const app = createApp(testAuth);

beforeAll(async () => {
  const result = await pool.query(
    `
        SELECT id
        FROM neon_auth."user"
        WHERE id = $1
    `,
    [TEST_USER_ID],
  );

  if (result.rowCount === 0) {
    throw new Error("Test user doesn't exist");
  }
});

afterAll(async () => {
  await pool.end();
});

describe("GET /api/budgets", () => {
  it("should fetch all budgets", async () => {
    const response = await request(app).get("/api/budgets");

    expect(response.status).toBe(200);
  });
});
