import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";



export const routeNotFoundHandler = (req: Request, res: Response, next: NextFunction) => {
  next(new AppError(404, "Route not found"));
};

const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  console.error("globalerrorhandler ------");
  console.error(err);

  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message = err.message || "Internal Server Error";

//if(err.sta)


  res.status(statusCode).json({
    success: false,
    message,
    ...(err instanceof AppError && err.errors ? { errors: err.errors } : {}),
  });
};

export default globalErrorHandler;