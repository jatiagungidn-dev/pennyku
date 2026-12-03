import { RequestHandler } from "express";
import { budgetService } from "./budget.service.js";

export const getBudgets: RequestHandler = async (req, res) => {
  const userId = req.auth!.userId;

  req.log.debug({ userId, query: req.query }, "Fetching budgets...");

  const budgets = await budgetService.getAll(userId, req.query);

  req.log.info(
    { userId, count: budgets.length, data: budgets },
    "Budgets fetched successfully",
  );

  res.status(200).json({ count: budgets.length, data: budgets });
};

export const createBudget: RequestHandler = async (req, res) => {
  const userId = req.auth!.userId;

  req.log.debug({ userId }, "Creating budget...");

  const budget = await budgetService.create(userId, req.body);

  req.log.info({ userId, budgetId: budget.id }, "Budget created successfully");

  res.status(201).json({ data: budget });
};
