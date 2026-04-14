"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.professionalRouter = void 0;
const express_1 = require("express");
const professional_controller_1 = require("../controllers/professional.controller");
const app_error_1 = require("../lib/app-error");
const async_handler_1 = require("../lib/async-handler");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const upload_middleware_1 = require("../middlewares/upload.middleware");
const professional_schema_1 = require("../validators/professional.schema");
const professionalRouter = (0, express_1.Router)();
exports.professionalRouter = professionalRouter;
professionalRouter.use(auth_middleware_1.requireAuth, auth_middleware_1.requireProfessional);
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
professionalRouter.get("/onboarding", (0, async_handler_1.asyncHandler)((req, res) => professional_controller_1.professionalController.getMyOnboarding(req, res)));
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
professionalRouter.post("/onboarding", upload_middleware_1.professionalOnboardingUpload.fields([
    { name: "identityDocument", maxCount: 1 },
    { name: "professionalPhoto", maxCount: 1 },
    { name: "medicalDegree", maxCount: 1 },
    { name: "specialtyDegree", maxCount: 1 },
    { name: "trainingCertificate", maxCount: 1 },
    { name: "practiceLicense", maxCount: 1 },
    { name: "professionalCard", maxCount: 1 },
]), (0, async_handler_1.asyncHandler)(async (req, res) => {
    const files = req.files;
    const validation = (0, professional_schema_1.validateProfessionalOnboardingPayload)(req.body, files);
    if (!validation.success) {
        throw new app_error_1.AppError(400, "Validation échouée.", validation.error);
    }
    req.body = validation.data;
    await professional_controller_1.professionalController.submitOnboarding(req, res);
}));
// Consultation routes
professionalRouter.get("/consultation-requests", (0, async_handler_1.asyncHandler)((req, res) => professional_controller_1.professionalController.getConsultationRequests(req, res)));
professionalRouter.get("/consultations", (0, async_handler_1.asyncHandler)((req, res) => professional_controller_1.professionalController.getConsultations(req, res)));
professionalRouter.patch("/consultation-requests/:id/accept", (0, async_handler_1.asyncHandler)((req, res) => professional_controller_1.professionalController.acceptRequest(req, res)));
professionalRouter.patch("/consultation-requests/:id/refuse", (0, async_handler_1.asyncHandler)((req, res) => professional_controller_1.professionalController.refuseRequest(req, res)));
professionalRouter.get("/consultations/:id/patient-dossier", (0, async_handler_1.asyncHandler)((req, res) => professional_controller_1.professionalController.getPatientDossier(req, res)));
