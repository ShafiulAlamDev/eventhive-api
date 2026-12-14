import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env";
import { pool } from "../config/db";
import type { Role } from "../types";
import { AppError } from "../utils/AppError";

const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const header = req.headers.authorization;
      if (!header) throw new AppError(401, "Authentication required");

      const token = header.startsWith("Bearer ")
        ? header.slice(7).trim()
        : header.trim();

      if (!token) {
        throw new AppError(401, "Authentication required");
      }

      const decoded = jwt.verify(
        token as string,
        config.jwt_secret,
      ) as JwtPayload;

     

      if (
        typeof decoded === "string" ||
        !Number.isInteger(decoded.id) ||
        (decoded.role !== "attendee" && decoded.role !== "organizer")
      ) {
        throw new AppError(401, "Invalid token");
      }
     

      const user = await pool.query(
        `
    SELECT * FROM users WHERE id=$1
    `,
        [decoded.id],
      );

      //console.log(user.rows[0]);


      if (user.rowCount === 0) {        
         throw new AppError(404, "User not found!!");
      }

     if (roles.length && !roles.includes(user.rows[0].role)) {
        return res.status(403).json({
          success: false,
          message: "caller is not an organizer",
        });
      }
      req.user = decoded;
      next();
    } catch (error) {
      if (
        error instanceof jwt.JsonWebTokenError ||
        error instanceof jwt.TokenExpiredError ||
        error instanceof jwt.NotBeforeError
      ) {
        return next(new AppError(401, "Invalid or expired token"));
      }
      next(error);
    }
  };
};
export default auth;
