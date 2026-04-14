import { supabaseAdmin } from "../config/supabase";
import { AppError } from "../lib/app-error";

export interface SendRequestInput {
  patientId: string;
  professionalId: string;
  symptoms: string;
  lat?: number;
  lng?: number;
}

export interface ConsultationRequest {
  id: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  symptoms: string;
  locationLat?: number;
  locationLng?: number;
  status: "pending" | "accepted" | "refused";
  createdAt: string;
}

export interface AcceptedConsultation extends ConsultationRequest {
  acceptedAt: string;
  patientProfile: Record<string, unknown> | null;
}

class ConsultationRequestService {
  async send(input: SendRequestInput) {
    const { data, error } = await supabaseAdmin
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
      if ((error as { code?: string })?.code === "42P01") {
        throw new AppError(503, "La table consultation_requests n'existe pas encore. Appliquez la migration 004.");
      }
      throw new AppError(500, "Impossible d'envoyer la demande de consultation.", error);
    }

    return { id: data.id, status: data.status };
  }

  async getPendingRequests(professionalId: string): Promise<ConsultationRequest[]> {
    const { data, error } = await supabaseAdmin
      .from("consultation_requests")
      .select("*")
      .eq("professional_id", professionalId)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (error) {
      if ((error as { code?: string })?.code === "42P01") return [];
      throw new AppError(500, "Impossible de récupérer les demandes.", error);
    }

    return this.enrichRequests(data ?? []);
  }

  async getAcceptedConsultations(professionalId: string): Promise<AcceptedConsultation[]> {
    const { data, error } = await supabaseAdmin
      .from("consultation_requests")
      .select("*")
      .eq("professional_id", professionalId)
      .eq("status", "accepted")
      .order("updated_at", { ascending: false });

    if (error) {
      if ((error as { code?: string })?.code === "42P01") return [];
      throw new AppError(500, "Impossible de récupérer les consultations.", error);
    }

    const requests = await this.enrichRequests(data ?? []);

    // Fetch patient profiles in parallel
    const withProfiles = await Promise.all(
      requests.map(async (req) => {
        const profile = await this.getPatientProfileById(req.patientId);
        return { ...req, acceptedAt: (data ?? []).find((d) => d.id === req.id)?.updated_at ?? "", patientProfile: profile };
      })
    );

    return withProfiles;
  }

  async accept(requestId: string, professionalId: string) {
    const { data, error } = await supabaseAdmin
      .from("consultation_requests")
      .update({ status: "accepted" })
      .eq("id", requestId)
      .eq("professional_id", professionalId)
      .eq("status", "pending")
      .select("*")
      .single();

    if (error || !data) {
      throw new AppError(400, "Impossible d'accepter cette demande.", error);
    }

    return { id: data.id, status: data.status };
  }

  async refuse(requestId: string, professionalId: string) {
    const { data, error } = await supabaseAdmin
      .from("consultation_requests")
      .update({ status: "refused" })
      .eq("id", requestId)
      .eq("professional_id", professionalId)
      .eq("status", "pending")
      .select("*")
      .single();

    if (error || !data) {
      throw new AppError(400, "Impossible de refuser cette demande.", error);
    }

    return { id: data.id, status: data.status };
  }

  async getPatientDossier(consultationId: string, professionalId: string) {
    // Verify there is an accepted consultation between them
    const { data: req, error: reqErr } = await supabaseAdmin
      .from("consultation_requests")
      .select("patient_id")
      .eq("id", consultationId)
      .eq("professional_id", professionalId)
      .eq("status", "accepted")
      .single();

    if (reqErr || !req) {
      throw new AppError(403, "Accès non autorisé à ce dossier patient.");
    }

    const profile = await this.getPatientProfileById(req.patient_id);
    return profile;
  }

  private async getPatientProfileById(patientId: string): Promise<Record<string, unknown> | null> {
    const { data, error } = await supabaseAdmin
      .from("patient_profiles")
      .select("*")
      .eq("user_id", patientId)
      .maybeSingle();

    if (error && (error as { code?: string })?.code !== "42P01") {
      console.error("[getPatientProfileById]", error);
    }

    if (!data) return null;

    return {
      userId:                  data.user_id,
      fullName:                data.full_name,
      dateOfBirth:             data.date_of_birth,
      address:                 data.address,
      phone:                   data.phone,
      identityDocumentUrl:     data.identity_document_url,
      emergencyContacts:       data.emergency_contacts ?? [],
      pastIllnesses:           data.past_illnesses,
      previousHospitalizations:data.previous_hospitalizations,
      surgeries:               data.surgeries,
      familyIllnesses:         data.family_illnesses,
      currentMedications:      data.current_medications ?? [],
      supplements:             data.supplements,
      drugAllergies:           data.drug_allergies,
      foodAllergies:           data.food_allergies,
      knownReactions:          data.known_reactions,
      medicalFiles:            data.medical_files ?? [],
      vaccinations:            data.vaccinations ?? [],
      currentSymptoms:         data.current_symptoms,
      symptomsSince:           data.symptoms_since,
      symptomsSeverity:        data.symptoms_severity,
      insuranceInfo:           data.insurance_info,
      referralLetterUrl:       data.referral_letter_url,
      consentDocumentUrl:      data.consent_document_url,
    };
  }

  private async enrichRequests(rows: Record<string, unknown>[]): Promise<ConsultationRequest[]> {
    // Fetch user metadata for each patient in parallel
    const enriched = await Promise.all(
      rows.map(async (row) => {
        const patientId = row.patient_id as string;
        let patientName = "Patient";
        let patientEmail = "";

        try {
          const { data } = await supabaseAdmin.auth.admin.getUserById(patientId);
          if (data.user) {
            patientEmail = data.user.email ?? "";
            patientName = (data.user.user_metadata?.fullName as string) || patientEmail || "Patient";
          }
        } catch {
          // fallback
        }

        return {
          id: row.id as string,
          patientId,
          patientName,
          patientEmail,
          symptoms: row.symptoms as string,
          locationLat: row.patient_location_lat as number | undefined,
          locationLng: row.patient_location_lng as number | undefined,
          status: row.status as "pending" | "accepted" | "refused",
          createdAt: row.created_at as string,
        };
      })
    );

    return enriched;
  }
}

export const consultationRequestService = new ConsultationRequestService();
