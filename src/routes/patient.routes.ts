import { Router } from "express";
import multer from "multer";

import { patientController } from "../controllers/patient.controller";
import { asyncHandler } from "../lib/async-handler";
import { requireAuth } from "../middlewares/auth.middleware";

const patientRouter = Router();
patientRouter.use(requireAuth);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

patientRouter.get(
  "/profile",
  asyncHandler((req, res) => patientController.getProfile(req, res)),
);

patientRouter.post(
  "/profile",
  upload.fields([
    { name: "identityDocument", maxCount: 1 },
    { name: "referralLetter", maxCount: 1 },
    { name: "consentDocument", maxCount: 1 },
    { name: "medicalFile", maxCount: 1 },
  ]),
  asyncHandler((req, res) => patientController.saveProfile(req, res)),
);

patientRouter.get(
  "/specialists",
  asyncHandler((req, res) => patientController.getSpecialists(req, res)),
);

patientRouter.post(
  "/consultation-request",
  asyncHandler((req, res) => patientController.sendConsultationRequest(req, res)),
);

patientRouter.patch(
  "/consultation-requests/:id/cancel",
  asyncHandler((req, res) => patientController.cancelConsultationRequest(req, res)),
);

patientRouter.get(
  "/consultation-history",
  asyncHandler((req, res) => patientController.getConsultationHistory(req, res)),
);

patientRouter.get(
  "/consultations/:id/messages",
  asyncHandler((req, res) => patientController.getMessages(req, res)),
);

patientRouter.post(
  "/consultations/:id/messages",
  asyncHandler((req, res) => patientController.sendMessage(req, res)),
);

patientRouter.get(
  "/prescriptions",
  asyncHandler((req, res) => patientController.getPrescriptions(req, res)),
);

export { patientRouter };
