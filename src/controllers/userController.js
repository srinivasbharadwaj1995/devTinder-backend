import ConnectionRequest from "../models/connectionRequest.js";
import User from "../models/user.js";
import { validateProfileUpdateData } from "../utils/validation.js";

const PUBLIC_USER_FIELDS =
  "firstName lastName profileImage about skills age gender location";

export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during fetching profile",
      error: error.message,
    });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const validation = validateProfileUpdateData(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.errors,
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.set(req.body);
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: Object.values(error.errors).map((err) => err.message),
      });
    }
    res.status(500).json({
      success: false,
      message: "Server error during updating profile",
      error: error.message,
    });
  }
};

export const deleteAccount = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    await ConnectionRequest.deleteMany({
      $or: [{ fromUserId: req.user._id }, { toUserId: req.user._id }],
    });

    res.clearCookie("token");

    return res.status(200).json({
      success: true,
      message: "Account deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during deleting account",
      error: error.message,
    });
  }
};

export const getRequests = async (req, res) => {
  try {
    const requests = await ConnectionRequest.find({
      toUserId: req.user._id,
      status: "interested",
    })
      .populate("fromUserId", PUBLIC_USER_FIELDS)
      .sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      // fromUserId is null if the sender's account no longer exists
      data: requests.filter((request) => request.fromUserId),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during fetching requests",
      error: error.message,
    });
  }
};

export const getConnections = async (req, res) => {
  try {
    const requests = await ConnectionRequest.find({
      $or: [{ fromUserId: req.user._id }, { toUserId: req.user._id }],
      status: "accepted",
    })
      .populate("fromUserId", PUBLIC_USER_FIELDS)
      .populate("toUserId", PUBLIC_USER_FIELDS)
      .sort({ updatedAt: -1 });

    // Show the other person in each match, not the logged-in user
    const connections = requests
      .filter((request) => request.fromUserId && request.toUserId)
      .map((request) =>
        request.fromUserId._id.toString() === req.user._id
          ? request.toUserId
          : request.fromUserId,
      );

    return res.status(200).json({
      success: true,
      data: connections,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during fetching connections",
      error: error.message,
    });
  }
};

export const getFeed = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);

    //Fetching all the requests for the loggedInUser
    const requests = await ConnectionRequest.find({
      $or: [{ fromUserId: req.user._id }, { toUserId: req.user._id }],
    }).select("fromUserId toUserId");

    // Hide myself and everyone I already have a request with
    const hiddenUserIds = [
      req.user._id,
      ...requests.flatMap((request) => [request.fromUserId, request.toUserId]),
    ];

    const users = await User.find({ _id: { $nin: hiddenUserIds } })
      .select(PUBLIC_USER_FIELDS)
      .sort({ _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return res.status(200).json({
      success: true,
      page,
      limit,
      data: users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during fetching feed",
      error: error.message,
    });
  }
};
