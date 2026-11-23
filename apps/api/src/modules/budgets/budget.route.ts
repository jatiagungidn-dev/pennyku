import { Router } from "express";
import { createBudget, getBudgets } from "./budget.controller.js";

const router = Router();

router.get("/", getBudgets);

router.post("/", createBudget);

export default router;
