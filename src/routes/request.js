import express from 'express';
import { authMiddleware } from '../middlewares/auth.js';
import { reviewRequest, sendRequest } from '../controllers/requestController.js';
const requestRouter = express.Router();

requestRouter.post("/send/:status/:toUserId", authMiddleware, sendRequest);
requestRouter.post("/review/:status/:requestId", authMiddleware, reviewRequest)

export default requestRouter
