import type { Request, Response } from "express";
import { bookingService } from "./booking.service";
import sendResponse from "../../utils/sencResponse";
import { AppError } from "../../utils/AppError";

const createBooking = async (req: Request, res: Response) => {
  try {
    const attendeeId = req.user?.id;
    if (!attendeeId) {
      throw new AppError(401, "Authentication required");
    }

    const result = await bookingService.createBookingIntoDB(
      attendeeId,
      req.body,
    );

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Tickets booked successfully",
      data: result,
    });
  } catch (error: any) {
    sendResponse(res, {
      statusCode: error.statusCode || 500,
      success: false,
      message: error?.message || "Internal Server Error",
      error: error.errors || error,
    });
  }
};

const getUserBookings = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError(401, "Authentication required");
    }

    const result = await bookingService.getUserBookingsFromDB(userId);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Bookings retrieved successfully",
      data: result,
    });
  } catch (error: any) {
    sendResponse(res, {
      statusCode: error.statusCode || 500,
      success: false,
      message: error?.message || "Internal Server Error",
      error: error.errors,
    });


  }
};

const cancelBooking = async (req: Request, res: Response) => {
  try {
    const idParam = req.params.id;
    const bookingId = Number(idParam);

    if (!idParam || !Number.isInteger(bookingId) || bookingId <= 0) {
      throw new AppError(400, "Invalid booking ID");
    }

    const userId = req.user?.id;
    if (!userId) {
      throw new AppError(401, "Authentication required");
    }

    const result = await bookingService.cancelBookingIntoDB(bookingId, userId);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Booking cancelled successfully",
      data: result,
    });
  } catch (error: any) {
    sendResponse(res, {
      statusCode: error.statusCode || 500,
      success: false,
      message: error?.message || "Internal Server Error",
      error: error.errors,
    });
  }
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
