import jwt from "jsonwebtoken";

export const authMiddleware = (req, res, next) => {
  try {
    // Get token from cookies
    const token = req.cookies.token;
    console.log("token", token)
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No token found. Please login first",
      });
    }

    // Verify token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );
    console.log("dec", decoded)
    // Attach user ID to request object
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
      error: error.message,
    });
  }
};
