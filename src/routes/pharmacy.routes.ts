import { Router } from "express";

import { pharmacyController } from "../controllers/pharmacy.controller";
import { asyncHandler } from "../lib/async-handler";

const pharmacyRouter = Router();

// Public endpoints — no auth required (secured by unique token in QR code)
pharmacyRouter.get(
  "/prescriptions/:id/verify",
  asyncHandler((req, res) => pharmacyController.verify(req, res)),
);

pharmacyRouter.patch(
  "/prescriptions/:id/dispense",
  asyncHandler((req, res) => pharmacyController.markDispensed(req, res)),
);

export { pharmacyRouter };
