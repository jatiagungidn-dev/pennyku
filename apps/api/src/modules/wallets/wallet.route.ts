import { Router } from "express";
import {
  createWallet,
  getWallets,
  updateWallet,
  walletDelete,
} from "./wallet.controller.js";

const router = Router();

router.get("/", getWallets);

router.post("/", createWallet);

router.patch("/:id", updateWallet);

router.delete("/:id", walletDelete);

export default router;
