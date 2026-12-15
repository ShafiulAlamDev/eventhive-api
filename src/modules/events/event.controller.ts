import type { Request, Response } from "express";
import { eventService } from "./event.service";
import sendResponse from "../../utils/sencResponse";
import { AppError } from "../../utils/AppError";

/**
 * getAllEvents - Controller function to get all events from the database
 * @param req
 * @param res
 */
const getAllEvents = async (req: Request, res: Response) => {
  //console.log("From Controller", req.user);

  console.log("getAllEvents", req);

  try {
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;
    const result = await eventService.getAllEventsFromDB(search);
    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result.rows,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
};

const createEvent = async (req: Request, res: Response) => {
  try {
    // console.log("From Controller --req--", req);
    const formData = req.body;
    formData.organizer_id = req.user?.id; // Assuming req.user is populated by the auth middleware
    formData.available_seats = formData.total_seats; // Set available_seats to total_seats

    const result = await eventService.createEventIntoDB(formData);

    // console.log("From Controller --result--", result);

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Event created successfully!",
      data: result,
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

const getSingleEvent = async (req: Request, res: Response) => {
  try {
    const id: any = req.params.id;
    const result = await eventService.getSingleEventFromDB(id);
    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Event retrieved successfully",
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


const updateEvent = async (req: Request, res: Response) => {
  try {
    const idParam = req.params.id;
    const eventId = Number(idParam);

    if (!idParam || !Number.isInteger(eventId) || eventId <= 0) {
      throw new AppError(400, "Invalid event ID");
    }

    const userID = req.user?.id;
    if (!userID) {
      throw new AppError(401, "Authentication required");
    }

    const result = await eventService.updateEventIntoDB(
      eventId,
      userID,
      req.body,
    );

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Event updated successfully",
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

const deleteEvent = async (req: Request, res: Response) => {
  try {
    const idParam = req.params.id;
    const eventId = Number(idParam);

    if (!idParam || !Number.isInteger(eventId) || eventId <= 0) {
      throw new AppError(400, "Invalid event ID");
    }

    const userID = req.user?.id;
    if (!userID) {
      throw new AppError(401, "Authentication required");
    }

    await eventService.deleteEventFromDB(eventId, userID);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Event deleted successfully",
      data: null,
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


export const eventController = {
  getAllEvents,
  createEvent,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
