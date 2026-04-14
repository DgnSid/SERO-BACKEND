"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.consultationRequestService = void 0;
const supabase_1 = require("../config/supabase");
const app_error_1 = require("../lib/app-error");
class ConsultationRequestService {
    async send(input) {
        const { data, error } = await supabase_1.supabaseAdmin
            .from("consultation_requests")
            .insert({
            patient_id: input.patientId,
            professional_id: input.professionalId,
            symptoms: input.symptoms,
            patient_location_lat: input.lat ?? null,
            patient_location_lng: input.lng ?? null,
            status: "pending",
        })
            .select("*")
            .single();
        if (error || !data) {
            if (error?.code === "42P01") {
                throw new app_error_1.AppError(503, "La table consultation_requests n'existe pas encore. Appliquez la migration 004.");
            }
            throw new app_error_1.AppError(500, "Impossible d'envoyer la demande de consultation.", error);
        }
        return { id: data.id, status: data.status };
    }
    async getPendingRequests(professionalId) {
        const { data, error } = await supabase_1.supabaseAdmin
            .from("consultation_requests")
            .select("*")
            .eq("professional_id", professionalId)
            .eq("status", "pending")
            .order("created_at", { ascending: false });
        if (error) {
            if (error?.code === "42P01")
                return [];
            throw new app_error_1.AppError(500, "Impossible de récupérer les demandes.", error);
        }
        return this.enrichRequests(data ?? []);
    }
    async getAcceptedConsultations(professionalId) {
        const { data, error } = await supabase_1.supabaseAdmin
            .from("consultation_requests")
            .select("*")
            .eq("professional_id", professionalId)
            .eq("status", "accepted")
            .order("updated_at", { ascending: false });
        if (error) {
            if (error?.code === "42P01")
                return [];
            throw new app_error_1.AppError(500, "Impossible de récupérer les consultations.", error);
        }
        const requests = await this.enrichRequests(data ?? []);
        // Fetch patient profiles in parallel
        const withProfiles = await Promise.all(requests.map(async (req) => {
            const profile = await this.getPatientProfileById(req.patientId);
            return { ...req, acceptedAt: (data ?? []).find((d) => d.id === req.id)?.updated_at ?? "", patientProfile: profile };
        }));
        return withProfiles;
    }
    async accept(requestId, professionalId) {
        const { data, error } = await supabase_1.supabaseAdmin
            .from("consultation_requests")
            .update({ status: "accepted" })
            .eq("id", requestId)
            .eq("professional_id", professionalId)
            .eq("status", "pending")
            .select("*")
            .single();
        if (error || !data) {
            throw new app_error_1.AppError(400, "Impossible d'accepter cette demande.", error);
        }
        return { id: data.id, status: data.status };
    }
    async refuse(requestId, professionalId) {
        const { data, error } = await supabase_1.supabaseAdmin
            .from("consultation_requests")
            .update({ status: "refused" })
            .eq("id", requestId)
            .eq("professional_id", professionalId)
            .eq("status", "pending")
            .select("*")
            .single();
        if (error || !data) {
            throw new app_error_1.AppError(400, "Impossible de refuser cette demande.", error);
        }
        return { id: data.id, status: data.status };
    }
    async getPatientDossier(consultationId, professionalId) {
        // Verify there is an accepted consultation between them
        const { data: req, error: reqErr } = await supabase_1.supabaseAdmin
            .from("consultation_requests")
            .select("patient_id")
            .eq("id", consultationId)
            .eq("professional_id", professionalId)
            .eq("status", "accepted")
            .single();
        if (reqErr || !req) {
            throw new app_error_1.AppError(403, "Accès non autorisé à ce dossier patient.");
        }
        const profile = await this.getPatientProfileById(req.patient_id);
        return profile;
    }
    async getPatientProfileById(patientId) {
        const { data, error } = await supabase_1.supabaseAdmin
            .from("patient_profiles")
            .select("*")
            .eq("user_id", patientId)
            .maybeSingle();
        if (error && error?.code !== "42P01") {
            console.error("[getPatientProfileById]", error);
        }
        if (!data)
            return null;
        return {
            userId: data.user_id,
            fullName: data.full_name,
            dateOfBirth: data.date_of_birth,
            address: data.address,
            phone: data.phone,
            identityDocumentUrl: data.identity_document_url,
            emergencyContacts: data.emergency_contacts ?? [],
            pastIllnesses: data.past_illnesses,
            previousHospitalizations: data.previous_hospitalizations,
            surgeries: data.surgeries,
            familyIllnesses: data.family_illnesses,
            currentMedications: data.current_medications ?? [],
            supplements: data.supplements,
            drugAllergies: data.drug_allergies,
            foodAllergies: data.food_allergies,
            knownReactions: data.known_reactions,
            medicalFiles: data.medical_files ?? [],
            vaccinations: data.vaccinations ?? [],
            currentSymptoms: data.current_symptoms,
            symptomsSince: data.symptoms_since,
            symptomsSeverity: data.symptoms_severity,
            insuranceInfo: data.insurance_info,
            referralLetterUrl: data.referral_letter_url,
            consentDocumentUrl: data.consent_document_url,
        };
    }
    async enrichRequests(rows) {
        // Fetch user metadata for each patient in parallel
        const enriched = await Promise.all(rows.map(async (row) => {
            const patientId = row.patient_id;
            let patientName = "Patient";
            let patientEmail = "";
            try {
                const { data } = await supabase_1.supabaseAdmin.auth.admin.getUserById(patientId);
                if (data.user) {
                    patientEmail = data.user.email ?? "";
                    patientName = data.user.user_metadata?.fullName || patientEmail || "Patient";
                }
            }
            catch {
                // fallback
            }
            return {
                id: row.id,
                patientId,
                patientName,
                patientEmail,
                symptoms: row.symptoms,
                locationLat: row.patient_location_lat,
                locationLng: row.patient_location_lng,
                status: row.status,
                createdAt: row.created_at,
            };
        }));
        return enriched;
    }
}
exports.consultationRequestService = new ConsultationRequestService();
