import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/user.js";
import { validateSignupData, validateLoginData } from "../utils/validation.js";

export const signup = async (req, res) => {
  try {
    // Step 1: Validate frontend data - NEVER TRUST FE DATA
    const validation = validateSignupData(req.body);

    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.errors,
      });
    }

    // Destructure request body
    const {
      firstName,
      lastName,
      email,
      password,
      age,
      gender,
      location,
      about,
      skills,
    } = req.body;

    const isUserExists = await User.findOne({ email });
    if (isUserExists) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      firstName,
      lastName,
      email,
      password: hashedPassword,
      age,
      gender,
      location,
      about,
      skills,
    });

    const token = jwt.sign(
      { _id: user._id },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      },
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.status(201).json({
      success: true,
      message: "User created successfully",
      user: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
      },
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
      message: "Server error during signup",
      error: error.message,
    });
  }
};

export const login = async (req, res) => {
  try {
    // Step 1: Validate frontend data
    const validation = validateLoginData(req.body);

    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.errors,
      });
    }

    //Destructure req.body
    const { email, password } = req.body;
    const isUserExists = await User.findOne({ email }).select("+password");
    if (!isUserExists) {
      return res.status(400).json({
        success: false,
        message: "User doesn't exist. Please signup and try again",
      });
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      isUserExists.password,
    );
    if (!isPasswordCorrect) {
      return res.status(400).json({
        success: false,
        message: "Password doesn't match",
      });
    }

    const token = jwt.sign({ _id: isUserExists._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        _id: isUserExists._id,
        firstName: isUserExists.firstName,
        lastName: isUserExists.lastName,
        email: isUserExists.email,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during login",
      error: error.message,
    });
  }
};

export const logout = async (req, res) => {
  try {
    res.clearCookie("token");

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during logout",
      error: error.message,
    });
  }
};
