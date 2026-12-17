import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import authRouter from "./routes/auth.js";
import userRouter from "./routes/user.js";
import requestRouter from "./routes/request.js";

dotenv.config();

const app = express();

// Middleware
app.use(
  cors({
    origin: "http://localhost:5173", // Frontend URL (change for production)
    credentials: true, // Allow cookies
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Routes
app.use("/auth", authRouter);
app.use("/user", userRouter)
app.use("/request", requestRouter);

// Test Route
app.get("/", (req, res) => {
  res.send("DevTinder Backend is running!");
});

// Health Check
app.get("/health", (req, res) => {
  res.status(200).json({ message: "Server is healthy" });
});

export default app;
