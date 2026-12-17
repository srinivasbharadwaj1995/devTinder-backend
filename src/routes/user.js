import express from "express";
import { authMiddleware } from "../middlewares/auth.js";
import {
  getProfile,
  updateProfile,
  deleteAccount,
  getRequests,
  getConnections,
  getFeed,
} from "../controllers/userController.js";

const userRouter = express.Router();

userRouter.get("/profile", authMiddleware, getProfile)
userRouter.patch("/profile", authMiddleware, updateProfile)
userRouter.delete("/account", authMiddleware, deleteAccount);
userRouter.get("/requests", authMiddleware, getRequests);
userRouter.get("/connections", authMiddleware, getConnections);
userRouter.get("/feed", authMiddleware, getFeed);

export default userRouter;