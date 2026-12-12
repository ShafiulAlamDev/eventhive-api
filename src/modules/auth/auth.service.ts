import bcrypt from "bcryptjs";
import { pool } from "../../config/db";
import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import config from "../../config/env";

import type { IUser } from "./user.interface";
import { AppError } from "../../utils/AppError";

const signUpUserIntoDB = async (payload: IUser) => {
  console.log("auth  servive payload", payload);
  const { name, email, password, role } = payload;

  const userObj = await pool.query("SELECT id FROM users WHERE email = $1", [
    payload.email,
  ]);
  if (userObj.rows.length)
    throw new AppError(409, "Duplicated email found", [
      { field: "email", message: "Email already registered" },
    ]);

  console.log(password);

  const hashPassword = await bcrypt.hash(password, 10);
  console.log(hashPassword);

  const result = await pool.query(
    `
  INSERT INTO users (name,email,password,role) VALUES
  ($1,$2,$3,COALESCE($4,'user')) RETURNING * 
    `,
    [name, email, hashPassword, role],
  );
  console.log("auth service result  ", result);
  delete result.rows[0].password;
  return result;
};

const loginUserIntoDB = async (payload: {
  email: string;
  password: string;
}) => {
  // Check if the user exist -> Done
  // Check if the password match -> Done
  // Check the user status -> Done
  // If pass all then generate jwt token -> Done

  const { email, password } = payload;

  const user = await pool.query(
    `
    SELECT * FROM users WHERE email=$1    
        `,
    [email],
  );
  console.log(user.rows[0]);
  if (user.rowCount === 0) {
    throw new Error("Invalid credentials!!");
  }

  const matchPassword = await bcrypt.compare(password, user.rows[0].password);

  if (!matchPassword) {
    throw new Error("Invalid credentials!!");
  }
  //  console.log(user.rows[0].is_Active);
  if (!user.rows[0].is_active) {
    throw new Error("Access denied!!");
  }

  const jwtPayload = {
    id: user.rows[0].id,
    //name: user.rows[0].name,
    //email: user.rows[0].email,
    role: user.rows[0].role,
  };

  const accessToken = jwt.sign(jwtPayload, config.jwt_secret, {
    expiresIn: config.jwt_expires_in as NonNullable<
      SignOptions["expiresIn"]
    >,
  });

  // const refreshToken = jwt.sign(jwtPayload, config.refresh_secret, {
  //   expiresIn: "10d",
  // });

  //return { accessToken, refreshToken, user: user.rows[0] };

  return { accessToken, user: user.rows[0] };
};

const generateAccessToken = async (token: string) => {
  if (!token) {
    throw new Error("Unauthorized access!!");
  }
  const decode = jwt.verify(
    token as string,
    config.refresh_secret,
  ) as JwtPayload;
  // console.log(decode);

  const user = await pool.query(
    `
    SELECT * FROM users WHERE email=$1
    `,
    [decode.email],
  );
  //   console.log(user.rows[0]);
  if (user.rowCount === 0) {
    throw new Error("User not found!!");
  }
  if (!user.rows[0].is_active) {
    throw new Error("Forbidden!!");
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
