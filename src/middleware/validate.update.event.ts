import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

const ALLOWED_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
] as const;

export const validateUpdateEvent = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const body = req.body || {};
  const providedFields = ALLOWED_FIELDS.filter(
    (field) => body[field] !== undefined,
  );

  if (providedFields.length === 0) {
    return next(
      new AppError(400, "At least one updatable field must be provided"),
    );
  }

  const errors: { field: string; message: string }[] = [];

  if (body.title !== undefined) {
    if (typeof body.title !== "string" || !body.title.trim()) {
      errors.push({ field: "title", message: "Title must be a non-empty string" });
    } else if (body.title.trim().length > 255) {
      errors.push({
        field: "title",
        message: "Title must be at most 255 characters",
      });
    }
  }

  if (body.description !== undefined) {
    if (typeof body.description !== "string" || !body.description.trim()) {
      errors.push({
        field: "description",
        message: "Description must be a non-empty string",
      });
    }
  }

  if (body.category !== undefined) {
    if (typeof body.category !== "string" || !body.category.trim()) {
      errors.push({
        field: "category",
        message: "Category must be a non-empty string",
      });
    } else if (body.category.trim().length > 100) {
      errors.push({
        field: "category",
        message: "Category must be at most 100 characters",
      });
    }
  }

  if (body.date !== undefined) {
    if (typeof body.date !== "string" || !body.date.trim()) {
      errors.push({ field: "date", message: "Date must be a valid string" });
    } else {
      const parsedDate = Date.parse(body.date);
      if (Number.isNaN(parsedDate)) {
        errors.push({ field: "date", message: "Invalid date format" });
      } else if (parsedDate <= Date.now()) {
        errors.push({
          field: "date",
          message: "Event date must be in the future",
        });
      }
    }
  }

  if (body.location !== undefined) {
    if (typeof body.location !== "string" || !body.location.trim()) {
      errors.push({
        field: "location",
        message: "Location must be a non-empty string",
      });
    }
  }

  if (body.total_seats !== undefined) {
    if (
      typeof body.total_seats !== "number" ||
      !Number.isInteger(body.total_seats) ||
      body.total_seats <= 0
    ) {
      errors.push({
        field: "total_seats",
        message: "Total seats must be a positive integer",
      });
    }
  }

  if (body.price !== undefined) {
    if (
      typeof body.price !== "number" ||
      !Number.isFinite(body.price) ||
      body.price < 0
    ) {
      errors.push({
        field: "price",
        message: "Price must be a non-negative number",
      });
    }
  }

  if (errors.length > 0) {
    return next(new AppError(400, "Validation failed", errors));
  }

  next();
};