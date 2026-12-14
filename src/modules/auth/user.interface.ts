import type { Role } from "../../types";

export interface IUser {
  name: string;
  email: string;
  password: string;
  role?: Role;
}

export interface ISignupUserPayload {
  name: string;
  email: string;
  password: string;
  role?: Role;
}

// Data accepted during login
export interface ILoginUserPayload {
  email?: string;
  password?: string;
}

// Safe user data returned without the password
export type IUserResponse = Omit<ISignupUserPayload, "password">;

// Data stored in the JWT
export interface IJwtPayload {
  id: number;
  role: Role;
}
