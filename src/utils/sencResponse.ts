import type { Response } from "express";

type TReponse<T> = {
  statusCode: number;
  success: boolean;
  message: string;
  data?: T;
  error?: any;
};

const sendResponse = <T>(res: Response, data: TReponse<T>) => {
  let error = data.error;

  if (error && typeof error === "object" && !Array.isArray(error)) {
    if ("statusCode" in error) {
      delete error.statusCode;
    }

    if (Object.keys(error).length === 0) {
      error = undefined;
    }
  }

  res.status(data.statusCode).json({
    success: data.success,
    message: data.message,
    data: data.data,
    error,
  });
};

export default sendResponse;
