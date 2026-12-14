import { Router } from "express";
import { authController } from "./auth.controller";
const router = Router();
import type { NextFunction, Request, Response } from "express";

/** 
const checkAuth = (req: Request, res: Response, next: NextFunction) => {
    console.log('Router Checking authentication...');
    const isAuthenticated = true;
    if (!isAuthenticated) {
        return res.status(401).send('Router aauth - Unauthorized router authentication required');
    }
    next();
};
const checkAuth2 = (req: Request, res: Response, next: NextFunction) => {
    console.log('Router Checking authentication...');
    const isAuthenticated = false;
    if (!isAuthenticated) {
        return res.status(401).send('Router auth - Unauthorized router authentication required----222');
    }
    next();
};
router.get("/router-auth-check", [checkAuth, checkAuth2], authController.signUpUser)
**/
router.post("/signup",authController.signUpUser)
router.post("/login",authController.loginUser)
router.post("/refresh-token", authController.generateToken)
export const authRoute = router;