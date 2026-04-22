import path from "path";

import type { Express } from "express";

import { hasServiceRole, supabaseAdmin } from "../config/supabase";
import { AppError } from "../lib/app-error";

const PATIENT_BUCKET = "patient-documents";

const sanitizeFileName = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9.\-_]+/g, "-");

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
}

export interface Medication {
  name: string;
  dosage: string;
  frequency: string;
}

export interface Vaccination {
  name: string;
  date: string;
}

export interface MedicalFile {
  label: string;
  url: string;
}

export interface PatientProfileData {
  userId: string;
  fullName?: string;
  dateOfBirth?: string;
  address?: string;
  phone?: string;
  heightCm?: number;
  weightKg?: number;
  identityDocumentUrl?: string;
  emergencyContacts?: EmergencyContact[];
  pastIllnesses?: string;
  previousHospitalizations?: string;
  surgeries?: string;
  familyIllnesses?: string;
  currentMedications?: Medication[];
  supplements?: string;
  drugAllergies?: string;
  foodAllergies?: string;
  knownReactions?: string;
  medicalFiles?: MedicalFile[];
  vaccinations?: Vaccination[];
  currentSymptoms?: string;
  symptomsSince?: string;
  symptomsSeverity?: string;
  insuranceInfo?: string;
  referralLetterUrl?: string;
  consentDocumentUrl?: string;
}

export interface SavePatientProfileInput extends PatientProfileData {
  files?: {
    identityDocument?: Express.Multer.File;
    referralLetter?: Express.Multer.File;
    consentDocument?: Express.Multer.File;
    medicalFile?: Express.Multer.File;
    medicalFileLabel?: string;
  };
}

export interface Specialist {
  userId: string;
  officialFullName: string;
  jobTitle: string;
  hospitalName: string;
  workplaceAddress: string;
  professionalPhotoUrl: string;
}

class PatientProfileService {
  private async ensureBucket() {
    if (!hasServiceRole) {
      throw new AppError(500, "SUPABASE_SERVICE_ROLE_KEY requis pour les uploads.");
    }
    const { data: buckets, error } = await supabaseAdmin.storage.listBuckets();
    if (error) throw new AppError(500, "Erreur vérification bucket.", error);

    if (!buckets.some((b) => b.name === PATIENT_BUCKET)) {
      const { error: createErr } = await supabaseAdmin.storage.createBucket(PATIENT_BUCKET, {
        public: false,
        fileSizeLimit: 10 * 1024 * 1024,
        allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
      });
      if (createErr) throw new AppError(500, "Impossible de créer le bucket patient.", createErr);
    }
  }

  private async uploadFile(userId: string, field: string, file: Express.Multer.File) {
    const ext = path.extname(file.originalname) || ".bin";
    const safe = sanitizeFileName(path.basename(file.originalname, ext));
    const filePath = `${userId}/${Date.now()}-${field}-${safe}${ext}`;

    const { error: upErr } = await supabaseAdmin.storage
      .from(PATIENT_BUCKET)
      .upload(filePath, file.buffer, { upsert: true, contentType: file.mimetype });

    if (upErr) throw new AppError(500, `Impossible d'uploader ${field}.`, upErr);

    const { data, error: signErr } = await supabaseAdmin.storage
      .from(PATIENT_BUCKET)
      .createSignedUrl(filePath, 315_360_000);

    if (signErr || !data?.signedUrl)
      throw new AppError(500, `Impossible de générer le lien pour ${field}.`, signErr);

    return data.signedUrl;
  }

  async get(userId: string): Promise<PatientProfileData | null> {
    const { data, error } = await supabaseAdmin
      .from("patient_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      if ((error as { code?: string }).code === "42P01") return null;
      throw new AppError(500, "Impossible de récupérer le profil patient.", error);
    }

    if (!data) return null;

    return {
      userId: data.user_id,
      fullName: data.full_name ?? undefined,
      dateOfBirth: data.date_of_birth ?? undefined,
      address: data.address ?? undefined,
      phone: data.phone ?? undefined,
      heightCm: data.height_cm != null ? Number(data.height_cm) : undefined,
      weightKg: data.weight_kg != null ? Number(data.weight_kg) : undefined,
      identityDocumentUrl: data.identity_document_url ?? undefined,
      emergencyContacts: data.emergency_contacts ?? [],
      pastIllnesses: data.past_illnesses ?? undefined,
      previousHospitalizations: data.previous_hospitalizations ?? undefined,
      surgeries: data.surgeries ?? undefined,
      familyIllnesses: data.family_illnesses ?? undefined,
      currentMedications: data.current_medications ?? [],
      supplements: data.supplements ?? undefined,
      drugAllergies: data.drug_allergies ?? undefined,
      foodAllergies: data.food_allergies ?? undefined,
      knownReactions: data.known_reactions ?? undefined,
      medicalFiles: data.medical_files ?? [],
      vaccinations: data.vaccinations ?? [],
      currentSymptoms: data.current_symptoms ?? undefined,
      symptomsSince: data.symptoms_since ?? undefined,
      symptomsSeverity: data.symptoms_severity ?? undefined,
      insuranceInfo: data.insurance_info ?? undefined,
      referralLetterUrl: data.referral_letter_url ?? undefined,
      consentDocumentUrl: data.consent_document_url ?? undefined,
    };
  }

  async save(input: SavePatientProfileInput): Promise<PatientProfileData> {
    const { files, userId, ...fields } = input;
    let identityDocumentUrl = fields.identityDocumentUrl;
    let referralLetterUrl = fields.referralLetterUrl;
    let consentDocumentUrl = fields.consentDocumentUrl;
    let medicalFiles = fields.medicalFiles ?? [];

    if (files && (files.identityDocument || files.referralLetter || files.consentDocument || files.medicalFile)) {
      await this.ensureBucket();

      if (files.identityDocument) {
        identityDocumentUrl = await this.uploadFile(userId, "identity-document", files.identityDocument);
      }
      if (files.referralLetter) {
        referralLetterUrl = await this.uploadFile(userId, "referral-letter", files.referralLetter);
      }
      if (files.consentDocument) {
        consentDocumentUrl = await this.uploadFile(userId, "consent-document", files.consentDocument);
      }
      if (files.medicalFile) {
        const url = await this.uploadFile(userId, "medical-file", files.medicalFile);
        medicalFiles = [...medicalFiles, { label: files.medicalFileLabel ?? "Document", url }];
      }
    }

    const row = {
      user_id: userId,
      full_name: fields.fullName ?? null,
      date_of_birth: fields.dateOfBirth || null,
      address: fields.address ?? null,
      phone: fields.phone ?? null,
      height_cm: fields.heightCm != null ? fields.heightCm : null,
      weight_kg: fields.weightKg != null ? fields.weightKg : null,
      identity_document_url: identityDocumentUrl ?? null,
      emergency_contacts: fields.emergencyContacts ?? [],
      past_illnesses: fields.pastIllnesses ?? null,
      previous_hospitalizations: fields.previousHospitalizations ?? null,
      surgeries: fields.surgeries ?? null,
      family_illnesses: fields.familyIllnesses ?? null,
      current_medications: fields.currentMedications ?? [],
      supplements: fields.supplements ?? null,
      drug_allergies: fields.drugAllergies ?? null,
      food_allergies: fields.foodAllergies ?? null,
      known_reactions: fields.knownReactions ?? null,
      medical_files: medicalFiles,
      vaccinations: fields.vaccinations ?? [],
      current_symptoms: fields.currentSymptoms ?? null,
      symptoms_since: fields.symptomsSince ?? null,
      symptoms_severity: fields.symptomsSeverity ?? null,
      insurance_info: fields.insuranceInfo ?? null,
      referral_letter_url: referralLetterUrl ?? null,
      consent_document_url: consentDocumentUrl ?? null,
    };

    const { data, error } = await supabaseAdmin
      .from("patient_profiles")
      .upsert(row, { onConflict: "user_id" })
      .select("*")
      .single();

    if (error || !data) {
      console.error("[patient_profiles upsert error]", JSON.stringify(error, null, 2));
      throw new AppError(500, "Impossible d'enregistrer le profil patient.", error);
    }

    return (await this.get(userId))!;
  }

  async getSpecialists(): Promise<Specialist[]> {
    const { data, error } = await supabaseAdmin
      .from("professional_profiles")
      .select("user_id, official_full_name, job_title, hospital_name, workplace_address, professional_photo_path")
      .eq("onboarding_completed", true);

    if (error) {
      if ((error as { code?: string }).code === "42P01") return [];
      throw new AppError(500, "Impossible de récupérer les spécialistes.", error);
    }

    return (data ?? []).map((row) => ({
      userId: row.user_id,
      officialFullName: row.official_full_name,
      jobTitle: row.job_title,
      hospitalName: row.hospital_name,
      workplaceAddress: row.workplace_address,
      professionalPhotoUrl: row.professional_photo_path ?? "",
    }));
  }
}

export const patientProfileService = new PatientProfileService();
