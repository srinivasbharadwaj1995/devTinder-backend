import express from "express";
import { authMiddleware } from "../middlewares/auth.js";
import {
  getProfile,
  updateProfile,
  deleteAccount,
} from "../controllers/userController.js";

const userRouter = express.Router();

userRouter.get("/profile", authMiddleware, getProfile)
userRouter.patch("/profile", authMiddleware, updateProfile)
userRouter.delete("/account", authMiddleware, deleteAccount)

export default userRouter;