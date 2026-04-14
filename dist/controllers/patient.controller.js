"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.patientController = void 0;
const consultation_request_service_1 = require("../services/consultation-request.service");
const patient_profile_service_1 = require("../services/patient-profile.service");
const parseJsonField = (value, fallback) => {
    if (typeof value === "string") {
        try {
            return JSON.parse(value);
        }
        catch {
            return fallback;
        }
    }
    return fallback;
};
class PatientController {
    async getProfile(req, res) {
        const profile = await patient_profile_service_1.patientProfileService.get(req.authUser.id);
        res.status(200).json({
            message: "Profil patient récupéré.",
            data: profile,
        });
    }
    async saveProfile(req, res) {
        const body = req.body;
        const files = (req.files ?? {});
        const profile = await patient_profile_service_1.patientProfileService.save({
            userId: req.authUser.id,
            fullName: typeof body.fullName === "string" ? body.fullName : undefined,
            dateOfBirth: typeof body.dateOfBirth === "string" ? body.dateOfBirth : undefined,
            address: typeof body.address === "string" ? body.address : undefined,
            phone: typeof body.phone === "string" ? body.phone : undefined,
            identityDocumentUrl: typeof body.identityDocumentUrl === "string" ? body.identityDocumentUrl : undefined,
            emergencyContacts: parseJsonField(body.emergencyContacts, []),
            pastIllnesses: typeof body.pastIllnesses === "string" ? body.pastIllnesses : undefined,
            previousHospitalizations: typeof body.previousHospitalizations === "string"
                ? body.previousHospitalizations
                : undefined,
            surgeries: typeof body.surgeries === "string" ? body.surgeries : undefined,
            familyIllnesses: typeof body.familyIllnesses === "string" ? body.familyIllnesses : undefined,
            currentMedications: parseJsonField(body.currentMedications, []),
            supplements: typeof body.supplements === "string" ? body.supplements : undefined,
            drugAllergies: typeof body.drugAllergies === "string" ? body.drugAllergies : undefined,
            foodAllergies: typeof body.foodAllergies === "string" ? body.foodAllergies : undefined,
            knownReactions: typeof body.knownReactions === "string" ? body.knownReactions : undefined,
            medicalFiles: parseJsonField(body.medicalFiles, []),
            vaccinations: parseJsonField(body.vaccinations, []),
            currentSymptoms: typeof body.currentSymptoms === "string" ? body.currentSymptoms : undefined,
            symptomsSince: typeof body.symptomsSince === "string" ? body.symptomsSince : undefined,
            symptomsSeverity: typeof body.symptomsSeverity === "string" ? body.symptomsSeverity : undefined,
            insuranceInfo: typeof body.insuranceInfo === "string" ? body.insuranceInfo : undefined,
            referralLetterUrl: typeof body.referralLetterUrl === "string" ? body.referralLetterUrl : undefined,
            consentDocumentUrl: typeof body.consentDocumentUrl === "string" ? body.consentDocumentUrl : undefined,
            files: {
                identityDocument: files.identityDocument?.[0],
                referralLetter: files.referralLetter?.[0],
                consentDocument: files.consentDocument?.[0],
                medicalFile: files.medicalFile?.[0],
                medicalFileLabel: typeof body.medicalFileLabel === "string" ? body.medicalFileLabel : undefined,
            },
        });
        res.status(200).json({
            message: "Profil patient sauvegardé.",
            data: profile,
        });
    }
    async getSpecialists(_req, res) {
        const specialists = await patient_profile_service_1.patientProfileService.getSpecialists();
        res.status(200).json({
            message: "Spécialistes récupérés.",
            data: specialists,
        });
    }
    async sendConsultationRequest(req, res) {
        const body = req.body;
        if (!body.professionalId || typeof body.professionalId !== "string") {
            res.status(400).json({ message: "professionalId requis." });
            return;
        }
        if (!body.symptoms || typeof body.symptoms !== "string") {
            res.status(400).json({ message: "symptoms requis." });
            return;
        }
        const result = await consultation_request_service_1.consultationRequestService.send({
            patientId: req.authUser.id,
            professionalId: body.professionalId,
            symptoms: body.symptoms,
            lat: typeof body.lat === "number" ? body.lat : undefined,
            lng: typeof body.lng === "number" ? body.lng : undefined,
        });
        res.status(201).json({
            message: "Demande de consultation envoyée.",
            data: result,
        });
    }
}
exports.patientController = new PatientController();
