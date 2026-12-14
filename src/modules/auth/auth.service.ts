import bcrypt from "bcryptjs";
import { pool } from "../../config/db";
import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import config from "../../config/env";
//port type { IUser } from "./user.interface";
import type { ISignupUserPayload, ILoginUserPayload } from "./user.interface";
import { AppError } from "../../utils/AppError";

/**
 * signUp user into database and generate JWT token
 * @param payload
 * @returns
 */

const signUpUserIntoDB = async (payload: ISignupUserPayload) => {
  const { name, email, password, role } = payload || {};

  // 400 validation failure
  const errors: { field: string; message: string }[] = [];

  if (!name || typeof name !== "string" || !name.trim()) {
    errors.push({ field: "name", message: "Name is required" });
  }

  if (!email || typeof email !== "string" || !email.trim()) {
    errors.push({ field: "email", message: "Email is required" });
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.push({ field: "email", message: "Invalid email format" });
  }

  if (!password || typeof password !== "string" || !password.trim()) {
    errors.push({ field: "password", message: "Password is required" });
  } else if (password.length < 6) {
    errors.push({
      field: "password",
      message: "Password must be at least 6 characters",
    });
  }

  if (role !== undefined && role !== "attendee" && role !== "organizer") {
    errors.push({
      field: "role",
      message: "Role must be either 'attendee' or 'organizer'",
    });
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const normalizedName = name!.trim();
  const normalizedEmail = email!.trim();

  const userObj = await pool.query("SELECT id FROM users WHERE email = $1", [
    normalizedEmail,
  ]);
  if (userObj.rows.length) {
    throw new AppError(409, "Duplicated email found", [
      { field: "email", message: "Email already registered" },
    ]);
  }

  const hashPassword = await bcrypt.hash(password!, 10);
  const result = await pool.query(
    `
    INSERT INTO users (name, email, password, role) VALUES
    ($1, $2, $3, COALESCE($4, 'attendee')) RETURNING *
    `,
    [normalizedName, normalizedEmail, hashPassword, role ?? null],
  );

  delete result.rows[0].password;
  return result;
};

/**
 * Login user into database and generate JWT token
 * @param payload
 * @returns
 */
const loginUserIntoDB = async (payload: ILoginUserPayload) => {
  const { email, password } = payload || {};

  // 400 validation failure
  const errors: { field: string; message: string }[] = [];
  if (!email || typeof email !== "string" || !email.trim()) {
    errors.push({ field: "email", message: "Email is required" });
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.push({ field: "email", message: "Invalid email format" });
  }
  if (!password || typeof password !== "string" || !password.trim()) {
    errors.push({ field: "password", message: "Password is required" });
  }
  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }
  const normalizedEmail = email!.trim();
  const user = await pool.query(`SELECT * FROM users WHERE email=$1`, [
    normalizedEmail,
  ]);
  if (user.rowCount === 0) {
    throw new AppError(401, "Invalid email or password");
  }
  const matchPassword = await bcrypt.compare(password!, user.rows[0].password);
  if (!matchPassword) {
    throw new AppError(401, "Invalid email or password");
  }

  const jwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role,
  };

  const token = jwt.sign(jwtPayload, config.jwt_secret, {
    expiresIn: config.jwt_expires_in as NonNullable<SignOptions["expiresIn"]>,
  });

  delete user.rows[0].password;
  delete user.rows[0].created_at;
  delete user.rows[0].updated_at;
  return { token, user: user.rows[0] };
};

const generateAccessToken = async (token: string) => {
  if (!token) {
    throw new AppError(401, "Unauthorized access!!");
  }
  const decode = jwt.verify(token as string, config.jwt_secret) as JwtPayload;
  // console.log(decode);

  const user = await pool.query(
    `
    SELECT * FROM users WHERE email=$1
    `,
    [decode.email],
  );
  //   console.log(user.rows[0]);
  if (user.rowCount === 0) {
    throw new AppError(404, "User not found!!");
  }
  if (!user.rows[0].is_active) {
    throw new AppError(403, "Forbidden!!");
  }

  const jwtPayload = {
    id: user.rows[0].id,
    name: user.rows[0].name,
    email: user.rows[0].email,
    role: user.rows[0].role,
  };

  const accessToken = jwt.sign(jwtPayload, config.jwt_secret, {
    expiresIn: "1h",
  });

  return { accessToken };
};

export const authService = {
  signUpUserIntoDB,
  loginUserIntoDB,
  generateAccessToken,
};
