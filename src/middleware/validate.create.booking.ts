import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";


export const validateCreateBooking = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { event_id, tickets_booked } = req.body || {};
  const errors: { field: string; message: string }[] = [];

  if (
    typeof event_id !== "number" ||
    !Number.isInteger(event_id) ||
    event_id <= 0
  ) {
    errors.push({
      field: "event_id",
      message: "event_id must be a positive integer",
    });
  }

  if (
    typeof tickets_booked !== "number" ||
    !Number.isInteger(tickets_booked) ||
    tickets_booked <= 0
  ) {
    errors.push({
      field: "tickets_booked",
      message: "tickets_booked must be a positive integer",
    });
  }

  if (errors.length > 0) {
    return next(new AppError(400, "Validation failed", errors));
  }

  next();
};