
import { Router } from "express";

import * as userController
  from "../controllers/user.controller";

import {
  authenticate,
  requireAdmin,
} from "../middleware/auth.middleware";

const router = Router();

router.get(
  "/",
  authenticate,
  requireAdmin,
  userController.getUsers
);

export default router;
