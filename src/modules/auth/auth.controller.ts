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
    console.error("auth controller error-----------");
    console.error(error);
    sendResponse(res, {
      statusCode: error.statusCode || 500,
      success: false,
      message: error?.message,
      error: error.errors || error,
    });

    // res.status(error.statusCode || 500).json({
    //   success: false,
    //   message: error?.message,
    //   error: error.errors || error,
    // });
  }
};



const loginUser = async (req: Request, res: Response) => {
  try {
    const result = await authService.loginUserIntoDB(req.body);

   // const { refreshToken } = result;

    // res.cookie("refreshToken", refreshToken, {
    //   secure: false, // http -> false , https -> true / In Production -> true
    //   httpOnly: true, // Prevent XSS attack
    //   sameSite: "lax", // "none" , "strict", "lax" -> CSRF
    //   // maxAge
    //   path: "/",
    //   domain: "localhost", // .example.com
    // });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "EventHive User login successfully!",
      data: result,
    });
  } catch (error: any) {
    sendResponse(res, {
      statusCode: 500,
      success: false,
      message: error?.message,
      error: error,
    });
  }
};

const generateToken = async (req: Request, res: Response) => {
  try {
    // console.log(req.cookies.refreshToken);
    const result = await authService.generateAccessToken(
      req.cookies.refreshToken,
    );

    res.status(200).json({
      success: true,
      message: "Access token generated successfully!",
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
};

export const authController = {
  signUpUser,
  loginUser,
  generateToken,
};
