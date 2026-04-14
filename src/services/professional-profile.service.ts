import path from "path";

import type { Express } from "express";

import { hasServiceRole, supabaseAdmin } from "../config/supabase";
import { AppError } from "../lib/app-error";
import type { ProfessionalProfile } from "../types/auth";
import { profileService } from "./profile.service";

const STORAGE_BUCKET = "professional-documents";

interface ProfessionalProfileRow {
  user_id: string;
  identity_document_path: string;
  official_full_name: string;
  birth_date: string;
  birth_place: string;
  professional_photo_path: string;
  medical_degree_path: string;
  specialty_degree_path: string | null;
  training_certificate_path: string;
  medical_order_number: string | null;
  practice_license_path: string;
  professional_card_path: string;
  hospital_name: string;
  workplace_address: string;
  department_name: string;
  job_title: string;
  professional_phone: string;
  professional_email: string;
  whatsapp_number: string;
  onboarding_completed: boolean;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}

interface ProfessionalOnboardingInput {
  userId: string;
  officialFullName: string;
  birthDate: string;
  birthPlace: string;
  medicalOrderNumber?: string;
  hospitalName: string;
  workplaceAddress: string;
  departmentName: string;
  jobTitle: string;
  professionalPhone: string;
  professionalEmail: string;
  whatsappNumber: string;
  files: {
    identityDocument: Express.Multer.File;
    professionalPhoto: Express.Multer.File;
    medicalDegree: Express.Multer.File;
    specialtyDegree?: Express.Multer.File;
    trainingCertificate: Express.Multer.File;
    practiceLicense: Express.Multer.File;
    professionalCard: Express.Multer.File;
  };
}

const mapProfessionalProfile = (row: ProfessionalProfileRow): ProfessionalProfile => ({
  userId: row.user_id,
  identityDocumentPath: row.identity_document_path,
  officialFullName: row.official_full_name,
  birthDate: row.birth_date,
  birthPlace: row.birth_place,
  professionalPhotoPath: row.professional_photo_path,
  medicalDegreePath: row.medical_degree_path,
  specialtyDegreePath: row.specialty_degree_path,
  trainingCertificatePath: row.training_certificate_path,
  medicalOrderNumber: row.medical_order_number,
  practiceLicensePath: row.practice_license_path,
  professionalCardPath: row.professional_card_path,
  hospitalName: row.hospital_name,
  workplaceAddress: row.workplace_address,
  departmentName: row.department_name,
  jobTitle: row.job_title,
  professionalPhone: row.professional_phone,
  professionalEmail: row.professional_email,
  whatsappNumber: row.whatsapp_number,
  onboardingCompleted: row.onboarding_completed,
  submittedAt: row.submitted_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const sanitizeFileName = (fileName: string) =>
  fileName.toLowerCase().replace(/[^a-z0-9.\-_]+/g, "-");

class ProfessionalProfileService {
  private isMissingProfessionalProfilesTable(error: unknown) {
    if (!error || typeof error !== "object") {
      return false;
    }

    const maybeError = error as { code?: string; message?: string; details?: string };

    return (
      maybeError.code === "42P01" ||
      maybeError.message?.includes("professional_profiles") ||
      maybeError.details?.includes("professional_profiles") ||
      false
    );
  }

  private async ensureStorageBucket() {
    if (!hasServiceRole) {
      throw new AppError(
        500,
        "La clé SUPABASE_SERVICE_ROLE_KEY est requise pour l'onboarding professionnel.",
      );
    }

    const { data: buckets, error: listError } = await supabaseAdmin.storage.listBuckets();

    if (listError) {
      throw new AppError(500, "Impossible de vérifier le bucket de documents.", listError);
    }

    const bucketExists = buckets.some((bucket) => bucket.name === STORAGE_BUCKET);

    if (bucketExists) {
      return;
    }

    const { error: createError } = await supabaseAdmin.storage.createBucket(STORAGE_BUCKET, {
      public: false,
      fileSizeLimit: 10 * 1024 * 1024,
      allowedMimeTypes: ["image/jpeg", "image/png", "application/pdf", "image/webp"],
    });

    if (createError) {
      throw new AppError(500, "Impossible de créer le bucket de documents.", createError);
    }
  }

  private async uploadDocument(userId: string, fieldName: string, file: Express.Multer.File) {
    const extension = path.extname(file.originalname) || ".bin";
    const safeFileName = sanitizeFileName(path.basename(file.originalname, extension));
    const filePath = `${userId}/${Date.now()}-${fieldName}-${safeFileName}${extension}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, file.buffer, {
        upsert: true,
        contentType: file.mimetype,
      });

    if (uploadError) {
      throw new AppError(500, `Impossible d'envoyer le fichier ${fieldName}.`, uploadError);
    }

    const { data: signedData, error: signedError } = await supabaseAdmin.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(filePath, 315_360_000); // ~10 ans

    if (signedError || !signedData?.signedUrl) {
      throw new AppError(500, `Impossible de générer le lien pour ${fieldName}.`, signedError);
    }

    return signedData.signedUrl;
  }

  async getByUserId(userId: string): Promise<ProfessionalProfile | null> {
    const { data, error } = await supabaseAdmin
      .from("professional_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      if (this.isMissingProfessionalProfilesTable(error)) {
        return null;
      }

      throw new AppError(500, "Impossible de récupérer le dossier professionnel.", error);
    }

    return data ? mapProfessionalProfile(data as ProfessionalProfileRow) : null;
  }

  async submitOnboarding(input: ProfessionalOnboardingInput): Promise<ProfessionalProfile> {
    await this.ensureStorageBucket();

    const profile = await profileService.getProfileByUserId(input.userId);

    if (!profile || profile.role !== "professional") {
      throw new AppError(403, "Cet onboarding est réservé aux professionnels de santé.");
    }

    const uploadedFiles = {
      identity_document_path: await this.uploadDocument(
        input.userId,
        "identity-document",
        input.files.identityDocument,
      ),
      professional_photo_path: await this.uploadDocument(
        input.userId,
        "professional-photo",
        input.files.professionalPhoto,
      ),
      medical_degree_path: await this.uploadDocument(
        input.userId,
        "medical-degree",
        input.files.medicalDegree,
      ),
      specialty_degree_path: input.files.specialtyDegree
        ? await this.uploadDocument(input.userId, "specialty-degree", input.files.specialtyDegree)
        : null,
      training_certificate_path: await this.uploadDocument(
        input.userId,
        "training-certificate",
        input.files.trainingCertificate,
      ),
      practice_license_path: await this.uploadDocument(
        input.userId,
        "practice-license",
        input.files.practiceLicense,
      ),
      professional_card_path: await this.uploadDocument(
        input.userId,
        "professional-card",
        input.files.professionalCard,
      ),
    };

    const { data, error } = await supabaseAdmin
      .from("professional_profiles")
      .upsert(
        {
          user_id: input.userId,
          official_full_name: input.officialFullName,
          birth_date: input.birthDate,
          birth_place: input.birthPlace,
          medical_order_number: input.medicalOrderNumber ?? null,
          hospital_name: input.hospitalName,
          workplace_address: input.workplaceAddress,
          department_name: input.departmentName,
          job_title: input.jobTitle,
          professional_phone: input.professionalPhone,
          professional_email: input.professionalEmail,
          whatsapp_number: input.whatsappNumber,
          onboarding_completed: true,
          submitted_at: new Date().toISOString(),
          ...uploadedFiles,
        },
        {
          onConflict: "user_id",
        },
      )
      .select("*")
      .single();

    if (error || !data) {
      console.error("[professional_profiles upsert error]", JSON.stringify(error, null, 2));
      throw new AppError(500, "Impossible d'enregistrer l'onboarding professionnel.", error);
    }

    await supabaseAdmin.auth.admin.updateUserById(input.userId, {
      user_metadata: { onboardingCompleted: true },
    });

    return mapProfessionalProfile(data as ProfessionalProfileRow);
  }
}

export const professionalProfileService = new ProfessionalProfileService();
