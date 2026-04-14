"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateProfessionalOnboardingPayload = exports.professionalOnboardingSchema = void 0;
const zod_1 = require("zod");
const requiredFileFields = [
    "identityDocument",
    "professionalPhoto",
    "medicalDegree",
    "trainingCertificate",
    "practiceLicense",
    "professionalCard",
];
exports.professionalOnboardingSchema = zod_1.z.object({
    officialFullName: zod_1.z.string().trim().min(2, "Le nom officiel est requis."),
    birthDate: zod_1.z.string().trim().min(1, "La date de naissance est requise."),
    birthPlace: zod_1.z.string().trim().min(2, "Le lieu de naissance est requis."),
    medicalOrderNumber: zod_1.z.string().trim().optional(),
    hospitalName: zod_1.z.string().trim().min(2, "Le lieu d'exercice est requis."),
    workplaceAddress: zod_1.z.string().trim().min(5, "L'adresse professionnelle est requise."),
    departmentName: zod_1.z.string().trim().min(2, "Le service est requis."),
    jobTitle: zod_1.z.string().trim().min(2, "Le poste occupé est requis."),
    professionalPhone: zod_1.z.string().trim().min(8, "Le téléphone professionnel est requis."),
    professionalEmail: zod_1.z.string().trim().email("L'email professionnel est invalide."),
    whatsappNumber: zod_1.z.string().trim().min(8, "Le numéro WhatsApp est requis."),
});
const validateProfessionalOnboardingPayload = (body, files) => {
    const bodyResult = exports.professionalOnboardingSchema.safeParse(body);
    if (!bodyResult.success) {
        return {
            success: false,
            error: bodyResult.error.flatten(),
        };
    }
    const missingFiles = requiredFileFields.filter((field) => !files[field]?.[0]);
    if (missingFiles.length > 0) {
        return {
            success: false,
            error: {
                formErrors: [`Pièces manquantes: ${missingFiles.join(", ")}`],
                fieldErrors: Object.fromEntries(missingFiles.map((field) => [field, ["Ce document est requis."]])),
            },
        };
    }
    return {
        success: true,
        data: bodyResult.data,
    };
};
exports.validateProfessionalOnboardingPayload = validateProfessionalOnboardingPayload;
