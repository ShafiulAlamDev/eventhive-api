import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

export const validateCreateEvent = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { title, description, category, date, location, total_seats, price } =
    req.body || {};

  const errors: { field: string; message: string }[] = [];

  if (typeof title !== "string" || !title.trim()) {
    errors.push({ field: "title", message: "Title is required" });
  } else if (title.trim().length > 255) {
    errors.push({
      field: "title",
      message: "Title must be at most 255 characters",
    });
  }

  if (typeof description !== "string" || !description.trim()) {
    errors.push({ field: "description", message: "Description is required" });
  }

  if (typeof category !== "string" || !category.trim()) {
    errors.push({ field: "category", message: "Category is required" });
  } else if (category.trim().length > 100) {
    errors.push({
      field: "category",
      message: "Category must be at most 100 characters",
    });
  }

  if (typeof date !== "string" || !date.trim()) {
    errors.push({ field: "date", message: "Date is required" });
  } else {
    const parsedDate = Date.parse(date);
    if (Number.isNaN(parsedDate)) {
      errors.push({ field: "date", message: "Invalid date format" });
    } else if (parsedDate <= Date.now()) {
      errors.push({
        field: "date",
        message: "Event date must be in the future",
      });
    }
  }

  if (typeof location !== "string" || !location.trim()) {
    errors.push({ field: "location", message: "Location is required" });
  }

  if (
    typeof total_seats !== "number" ||
    !Number.isInteger(total_seats) ||
    total_seats <= 0
  ) {
    errors.push({
      field: "total_seats",
      message: "Total seats must be a positive integer",
    });
  }

  if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
    errors.push({
      field: "price",
      message: "Price must be a non-negative number",
    });
  }

  if (errors.length > 0) {
    return next(new AppError(400, "Validation failed", errors));
  }

  req.body.available_seats = total_seats;

  next();
};

export default validateCreateEvent;