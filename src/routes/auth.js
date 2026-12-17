import express from "express";
import { rateLimit } from "express-rate-limit";
import { signup, login, logout } from "../controllers/authController.js";

const authRouter = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10, // per IP address
  message: {
    success: false,
    message: "Too many login attempts. Please try again later",
  },
});

authRouter.post("/signup", signup);
authRouter.post("/login", loginLimiter, login);
authRouter.post("/logout", logout);

export default authRouter;