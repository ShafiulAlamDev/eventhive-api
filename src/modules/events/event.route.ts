import { Router } from "express";
import { eventController } from "./event.controller";
const router = Router();
import type { NextFunction, Request, Response } from "express";
import auth from "../../middleware/auth";
import validateCreateEvent from "../../middleware/validate.create.event";

import { USER_ROLE } from "../../types/index";
import { validateUpdateEvent } from "../../middleware/validate.update.event";

router.get("/", eventController.getAllEvents); // public access route

router.post(
  "/",
  [auth(USER_ROLE.organizer), validateCreateEvent],
  eventController.createEvent,
);
router.get("/:id", eventController.getSingleEvent);

router.patch(
  "/:id",
  auth(USER_ROLE.organizer),
  validateUpdateEvent,
  eventController.updateEvent,
);


router.delete(
  "/:id",
  auth(USER_ROLE.organizer),
  eventController.deleteEvent,
); 

export const eventRoute = router;
