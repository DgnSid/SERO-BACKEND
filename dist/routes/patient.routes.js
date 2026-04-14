"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.patientRouter = void 0;
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const patient_controller_1 = require("../controllers/patient.controller");
const async_handler_1 = require("../lib/async-handler");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const patientRouter = (0, express_1.Router)();
exports.patientRouter = patientRouter;
patientRouter.use(auth_middleware_1.requireAuth);
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 },
});
patientRouter.get("/profile", (0, async_handler_1.asyncHandler)((req, res) => patient_controller_1.patientController.getProfile(req, res)));
patientRouter.post("/profile", upload.fields([
    { name: "identityDocument", maxCount: 1 },
    { name: "referralLetter", maxCount: 1 },
    { name: "consentDocument", maxCount: 1 },
    { name: "medicalFile", maxCount: 1 },
]), (0, async_handler_1.asyncHandler)((req, res) => patient_controller_1.patientController.saveProfile(req, res)));
patientRouter.get("/specialists", (0, async_handler_1.asyncHandler)((req, res) => patient_controller_1.patientController.getSpecialists(req, res)));
patientRouter.post("/consultation-request", (0, async_handler_1.asyncHandler)((req, res) => patient_controller_1.patientController.sendConsultationRequest(req, res)));
