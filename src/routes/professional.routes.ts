import type { Express } from "express";
import { Router } from "express";
import multer from "multer";

import { professionalController } from "../controllers/professional.controller";
import { AppError } from "../lib/app-error";
import { asyncHandler } from "../lib/async-handler";
import { requireAuth, requireProfessional } from "../middlewares/auth.middleware";
import { professionalOnboardingUpload } from "../middlewares/upload.middleware";
import { validateProfessionalOnboardingPayload } from "../validators/professional.schema";

const professionalRouter = Router();

professionalRouter.use(requireAuth, requireProfessional);

/**
 * @openapi
 * /api/professionals/onboarding:
 *   get:
 *     tags:
 *       - Professionals
 *     summary: Récupère l'état du dossier professionnel du médecin connecté.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dossier professionnel.
 */
professionalRouter.get(
  "/onboarding",
  asyncHandler((req, res) => professionalController.getMyOnboarding(req, res)),
);

/**
 * @openapi
 * /api/professionals/onboarding:
 *   post:
 *     tags:
 *       - Professionals
 *     summary: Soumet le dossier d'onboarding professionnel avec pièces justificatives.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Dossier complété.
 */
professionalRouter.post(
  "/onboarding",
  professionalOnboardingUpload.fields([
    { name: "identityDocument", maxCount: 1 },
    { name: "professionalPhoto", maxCount: 1 },
    { name: "medicalDegree", maxCount: 1 },
    { name: "specialtyDegree", maxCount: 1 },
    { name: "trainingCertificate", maxCount: 1 },
    { name: "practiceLicense", maxCount: 1 },
    { name: "professionalCard", maxCount: 1 },
  ]),
  asyncHandler(async (req, res) => {
    const files = req.files as Record<string, Express.Multer.File[] | undefined>;
    const validation = validateProfessionalOnboardingPayload(
      req.body as Record<string, unknown>,
      files,
    );

    if (!validation.success) {
      throw new AppError(400, "Validation échouée.", validation.error);
    }

    req.body = validation.data;
    await professionalController.submitOnboarding(req, res);
  }),
);

// Consultation routes
professionalRouter.get(
  "/consultation-requests",
  asyncHandler((req, res) => professionalController.getConsultationRequests(req, res)),
);

professionalRouter.get(
  "/consultations",
  asyncHandler((req, res) => professionalController.getConsultations(req, res)),
);

professionalRouter.patch(
  "/consultation-requests/:id/accept",
  asyncHandler((req, res) => professionalController.acceptRequest(req, res)),
);

professionalRouter.patch(
  "/consultation-requests/:id/refuse",
  asyncHandler((req, res) => professionalController.refuseRequest(req, res)),
);

professionalRouter.get(
  "/consultations/:id/patient-dossier",
  asyncHandler((req, res) => professionalController.getPatientDossier(req, res)),
);

// PDF routes
const pdfUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

professionalRouter.get(
  "/consultations/:id/pdfs",
  asyncHandler((req, res) => professionalController.listPdfs(req, res)),
);

professionalRouter.post(
  "/consultations/:id/pdfs",
  pdfUpload.fields([{ name: "pdfFile", maxCount: 1 }]),
  asyncHandler((req, res) => professionalController.savePdf(req, res)),
);

professionalRouter.delete(
  "/consultations/pdfs/:pdfId",
  asyncHandler((req, res) => professionalController.deletePdf(req, res)),
);

// Chat routes
professionalRouter.get(
  "/consultations/:id/messages",
  asyncHandler((req, res) => professionalController.getMessages(req, res)),
);

professionalRouter.post(
  "/consultations/:id/messages",
  asyncHandler((req, res) => professionalController.sendMessage(req, res)),
);

// Prescription routes
professionalRouter.get(
  "/consultations/:id/prescriptions",
  asyncHandler((req, res) => professionalController.listPrescriptions(req, res)),
);

professionalRouter.post(
  "/consultations/:id/prescriptions",
  asyncHandler((req, res) => professionalController.createPrescription(req, res)),
);

professionalRouter.delete(
  "/consultations/prescriptions/:prescriptionId",
  asyncHandler((req, res) => professionalController.deletePrescription(req, res)),
);

export { professionalRouter };
