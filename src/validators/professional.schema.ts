import type { Express } from "express";
import { z } from "zod";

const requiredFileFields = [
  "identityDocument",
  "professionalPhoto",
  "medicalDegree",
  "trainingCertificate",
  "practiceLicense",
  "professionalCard",
] as const;

export const professionalOnboardingSchema = z.object({
  officialFullName: z.string().trim().min(2, "Le nom officiel est requis."),
  birthDate: z.string().trim().min(1, "La date de naissance est requise."),
  birthPlace: z.string().trim().min(2, "Le lieu de naissance est requis."),
  medicalOrderNumber: z.string().trim().optional(),
  hospitalName: z.string().trim().min(2, "Le lieu d'exercice est requis."),
  workplaceAddress: z.string().trim().min(5, "L'adresse professionnelle est requise."),
  departmentName: z.string().trim().min(2, "Le service est requis."),
  jobTitle: z.string().trim().min(2, "Le poste occupé est requis."),
  professionalPhone: z.string().trim().min(8, "Le téléphone professionnel est requis."),
  professionalEmail: z.string().trim().email("L'email professionnel est invalide."),
  whatsappNumber: z.string().trim().min(8, "Le numéro WhatsApp est requis."),
});

export const validateProfessionalOnboardingPayload = (
  body: Record<string, unknown>,
  files: Record<string, Express.Multer.File[] | undefined>,
) => {
  const bodyResult = professionalOnboardingSchema.safeParse(body);

  if (!bodyResult.success) {
    return {
      success: false as const,
      error: bodyResult.error.flatten(),
    };
  }

  const missingFiles = requiredFileFields.filter((field) => !files[field]?.[0]);

  if (missingFiles.length > 0) {
    return {
      success: false as const,
      error: {
        formErrors: [`Pièces manquantes: ${missingFiles.join(", ")}`],
        fieldErrors: Object.fromEntries(
          missingFiles.map((field) => [field, ["Ce document est requis."]]),
        ),
      },
    };
  }

  return {
    success: true as const,
    data: bodyResult.data,
  };
};
