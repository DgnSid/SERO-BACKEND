"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.professionalProfileService = void 0;
const path_1 = __importDefault(require("path"));
const supabase_1 = require("../config/supabase");
const app_error_1 = require("../lib/app-error");
const profile_service_1 = require("./profile.service");
const STORAGE_BUCKET = "professional-documents";
const mapProfessionalProfile = (row) => ({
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
const sanitizeFileName = (fileName) => fileName.toLowerCase().replace(/[^a-z0-9.\-_]+/g, "-");
class ProfessionalProfileService {
    isMissingProfessionalProfilesTable(error) {
        if (!error || typeof error !== "object") {
            return false;
        }
        const maybeError = error;
        return (maybeError.code === "42P01" ||
            maybeError.message?.includes("professional_profiles") ||
            maybeError.details?.includes("professional_profiles") ||
            false);
    }
    async ensureStorageBucket() {
        if (!supabase_1.hasServiceRole) {
            throw new app_error_1.AppError(500, "La clé SUPABASE_SERVICE_ROLE_KEY est requise pour l'onboarding professionnel.");
        }
        const { data: buckets, error: listError } = await supabase_1.supabaseAdmin.storage.listBuckets();
        if (listError) {
            throw new app_error_1.AppError(500, "Impossible de vérifier le bucket de documents.", listError);
        }
        const bucketExists = buckets.some((bucket) => bucket.name === STORAGE_BUCKET);
        if (bucketExists) {
            return;
        }
        const { error: createError } = await supabase_1.supabaseAdmin.storage.createBucket(STORAGE_BUCKET, {
            public: false,
            fileSizeLimit: 10 * 1024 * 1024,
            allowedMimeTypes: ["image/jpeg", "image/png", "application/pdf", "image/webp"],
        });
        if (createError) {
            throw new app_error_1.AppError(500, "Impossible de créer le bucket de documents.", createError);
        }
    }
    async uploadDocument(userId, fieldName, file) {
        const extension = path_1.default.extname(file.originalname) || ".bin";
        const safeFileName = sanitizeFileName(path_1.default.basename(file.originalname, extension));
        const filePath = `${userId}/${Date.now()}-${fieldName}-${safeFileName}${extension}`;
        const { error: uploadError } = await supabase_1.supabaseAdmin.storage
            .from(STORAGE_BUCKET)
            .upload(filePath, file.buffer, {
            upsert: true,
            contentType: file.mimetype,
        });
        if (uploadError) {
            throw new app_error_1.AppError(500, `Impossible d'envoyer le fichier ${fieldName}.`, uploadError);
        }
        const { data: signedData, error: signedError } = await supabase_1.supabaseAdmin.storage
            .from(STORAGE_BUCKET)
            .createSignedUrl(filePath, 315360000); // ~10 ans
        if (signedError || !signedData?.signedUrl) {
            throw new app_error_1.AppError(500, `Impossible de générer le lien pour ${fieldName}.`, signedError);
        }
        return signedData.signedUrl;
    }
    async getByUserId(userId) {
        const { data, error } = await supabase_1.supabaseAdmin
            .from("professional_profiles")
            .select("*")
            .eq("user_id", userId)
            .maybeSingle();
        if (error) {
            if (this.isMissingProfessionalProfilesTable(error)) {
                return null;
            }
            throw new app_error_1.AppError(500, "Impossible de récupérer le dossier professionnel.", error);
        }
        return data ? mapProfessionalProfile(data) : null;
    }
    async submitOnboarding(input) {
        await this.ensureStorageBucket();
        const profile = await profile_service_1.profileService.getProfileByUserId(input.userId);
        if (!profile || profile.role !== "professional") {
            throw new app_error_1.AppError(403, "Cet onboarding est réservé aux professionnels de santé.");
        }
        const uploadedFiles = {
            identity_document_path: await this.uploadDocument(input.userId, "identity-document", input.files.identityDocument),
            professional_photo_path: await this.uploadDocument(input.userId, "professional-photo", input.files.professionalPhoto),
            medical_degree_path: await this.uploadDocument(input.userId, "medical-degree", input.files.medicalDegree),
            specialty_degree_path: input.files.specialtyDegree
                ? await this.uploadDocument(input.userId, "specialty-degree", input.files.specialtyDegree)
                : null,
            training_certificate_path: await this.uploadDocument(input.userId, "training-certificate", input.files.trainingCertificate),
            practice_license_path: await this.uploadDocument(input.userId, "practice-license", input.files.practiceLicense),
            professional_card_path: await this.uploadDocument(input.userId, "professional-card", input.files.professionalCard),
        };
        const { data, error } = await supabase_1.supabaseAdmin
            .from("professional_profiles")
            .upsert({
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
        }, {
            onConflict: "user_id",
        })
            .select("*")
            .single();
        if (error || !data) {
            console.error("[professional_profiles upsert error]", JSON.stringify(error, null, 2));
            throw new app_error_1.AppError(500, "Impossible d'enregistrer l'onboarding professionnel.", error);
        }
        await supabase_1.supabaseAdmin.auth.admin.updateUserById(input.userId, {
            user_metadata: { onboardingCompleted: true },
        });
        return mapProfessionalProfile(data);
    }
}
exports.professionalProfileService = new ProfessionalProfileService();
