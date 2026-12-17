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
