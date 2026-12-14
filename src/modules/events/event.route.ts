import { Router } from "express";
import { eventController } from "./event.controller";
const router = Router();
import type { NextFunction, Request, Response } from "express";
import auth from "../../middleware/auth";
import validateCreateEvent from "../../middleware/validate.create.event";

import { USER_ROLE } from "../../types/index";

router.get("/", eventController.getAllEvents); // public access route

router.post(
  "/",
  [auth(USER_ROLE.organizer), validateCreateEvent],
  eventController.createEvent,
);
router.get("/:id", eventController.getSingleEvent);

export const eventRoute = router;
