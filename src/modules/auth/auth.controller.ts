import type { Request, Response } from "express";
import { authService } from "./auth.service";
import sendResponse from "../../utils/sencResponse";

const signUpUser = async (req: Request, res: Response) => {
  try {
    const result = await authService.signUpUserIntoDB(req.body);
    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "User created!!",
      data: result.rows[0],
    });
  } catch (error: any) {
    sendResponse(res, {
      statusCode: error.statusCode || 500,
      success: false,
      message: error?.message,
      error: error.errors || error,
    });
  }
};

const loginUser = async (req: Request, res: Response) => {
  try {
    const result = await authService.loginUserIntoDB(req.body);
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error: any) {
    // res.status(error.statusCode || 500).json({
    //   success: false,
    //   message: error?.message || "Internal Server Error",
    //   ...(error?.errors ? { errors: error.errors } : {}),
    // });
    sendResponse(res, {
      statusCode: error.statusCode || 500,
      success: false,
      message: error?.message,
      error: error.errors || error,
    });
  }
};

const generateToken = async (req: Request, res: Response) => {
  try {
    const result = await authService.generateAccessToken(
      req.cookies.refreshToken,
    );
    res.status(200).json({
      success: true,
      message: "Access token generated successfully!",
      data: result,
    });
  } catch (error: any) {
    // res.status(500).json({
    //   success: false,
    //   message: error?.message,
    //   error: error,
    // });

    sendResponse(res, {
      statusCode: error.statusCode || 500,
      success: false,
      message: error?.message,
      error: error.errors || error,
    });
  }
};

export const authController = {
  signUpUser,
  loginUser,
  generateToken,
};
