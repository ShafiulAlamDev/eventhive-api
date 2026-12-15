import express, {
  type Application,
  type Request,
  type Response,
} from "express";

import { authRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/events/event.route";
import logger from "./middleware/logger";
import globalErrorHandler, { routeNotFoundHandler } from "./middleware/globalErrorHandler";
import cors from "cors";
import cookieParser from "cookie-parser";
import { bookingRoute } from "./modules/bookings/booking.route";
const app: Application = express();

const corsOptions = {
  origin: ["http://localhost:3000"],
  optionsSuccessStatus: 200,
};
//app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));
//app.use(logger);

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "This is event hive root route",
    author: "ShafiulAlamDev",
  });
});

app.use("/api/v1/bookings", bookingRoute);
// Global Error Handling Middleware
app.use(routeNotFoundHandler);
app.use(globalErrorHandler);
export default app;
