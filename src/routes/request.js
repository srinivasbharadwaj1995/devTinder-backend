import express from 'express';
import { authMiddleware } from '../middlewares/auth.js';
import { sendRequest } from '../controllers/requestController.js';
const requestRouter = express.Router();

requestRouter.post("/send/:status/:toUserId", authMiddleware, sendRequest)

export default requestRouter
