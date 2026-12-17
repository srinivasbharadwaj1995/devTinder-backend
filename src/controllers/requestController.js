import mongoose from "mongoose";
import ConnectionRequest from "../models/connectionRequest.js";
import User from "../models/user.js";

export const sendRequest = async (req, res) => {
  try {
    const fromUserId = req.user._id;
    const { status, toUserId } = req.params;

    //1.Only Ignored and interested can be sent
    const allowedStatuses = ["interested", "ignored"];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `${status} is not a valid status`,
      });
    }

    //2.can't send a request to yourself
    if (fromUserId === toUserId.toLowerCase()) {
      return res.status(400).json({
        success: false,
        message: "You can't send a request to yourself",
      });
    }

    //3: does the toUserId user exist?
    if (!mongoose.isValidObjectId(toUserId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user id",
      });
    }
    const toUser = await User.findById(toUserId);
    if (!toUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    //4.Is there a request in either direction - only one way direction can be sent
    const existingRequest = await ConnectionRequest.findOne({
      $or: [
        { fromUserId, toUserId },
        { fromUserId: toUserId, toUserId: fromUserId },
      ],
    });
    if (existingRequest) {
      return res.status(409).json({
        success: false,
        message: "A request already exists between you and this user",
      });
    }

    //5.Save the request
    const connectionRequest = await ConnectionRequest.create({
      fromUserId,
      toUserId,
      status,
    });

    return res.status(201).json({
      success: true,
      message: "Request sent successfully",
      data: connectionRequest,
    });
  } catch (error) {
    // 11000 = unique index rejected a duplicate sent at the same moment
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A request already exists between you and this user",
      });
    }
    res.status(500).json({
      success: false,
      message: "Server error during sending request",
      error: error.message,
    });
  }
};

export const reviewRequest = async (req, res) => {
  try {
    const { status, requestId } = req.params;

    // 1. Is status "accepted" or "rejected"? If not, 400
    const allowedStatuses = ["accepted", "rejected"];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `${status} is not a valid status`,
      });
    }
    // 2. Is requestId a valid ObjectId? If not, 400
    if (!mongoose.isValidObjectId(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request id",
      });
    }
    // 3. Find the request (the query above). If nothing is found, 404
    const connectionRequest = await ConnectionRequest.findOne({
      _id: requestId,
      toUserId: req.user._id,
      status: "interested",
    });
    if (!connectionRequest) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    // 4. Change the status and save
    connectionRequest.status = status;
    // 5. Return 200 with the updated request
    await connectionRequest.save();
    return res.status(200).json({
      success: true,
      message: `Request ${status} successfully`,
      data: connectionRequest,
    });
  } catch (error) {    
    res.status(500).json({
      success: false,
      message: "Server error during reviewing request",
      error: error.message,
    });
  }
};
