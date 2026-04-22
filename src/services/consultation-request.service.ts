import type { Express } from "express";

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
  professionalId: string;
  patientName: string;
  patientEmail: string;
  symptoms: string;
  locationLat?: number;
  locationLng?: number;
  status: "pending" | "accepted" | "refused" | "cancelled";
  createdAt: string;
  updatedAt: string;
}

export interface ConsultationPdf {
  id: string;
  consultationRequestId: string;
  fileName: string;
  storageUrl: string;
  createdAt: string;
}

const PDF_BUCKET = "consultation-pdfs";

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

  async cancelRequest(requestId: string, patientId: string) {
    const { data, error } = await supabaseAdmin
      .from("consultation_requests")
      .update({ status: "cancelled" })
      .eq("id", requestId)
      .eq("patient_id", patientId)
      .eq("status", "pending")
      .select("*")
      .single();

    if (error || !data) {
      throw new AppError(400, "Impossible d'annuler cette demande.", error);
    }

    return { id: data.id, status: data.status };
  }

  async getPatientHistory(patientId: string): Promise<ConsultationRequest[]> {
    const { data, error } = await supabaseAdmin
      .from("consultation_requests")
      .select("*")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false });

    if (error) {
      if ((error as { code?: string })?.code === "42P01") return [];
      throw new AppError(500, "Impossible de récupérer l'historique.", error);
    }

    return (data ?? []).map((row) => ({
      id:             row.id,
      patientId:      row.patient_id,
      professionalId: row.professional_id,
      patientName:    "",
      patientEmail:   "",
      symptoms:       row.symptoms,
      locationLat:    row.patient_location_lat,
      locationLng:    row.patient_location_lng,
      status:         row.status,
      createdAt:      row.created_at,
      updatedAt:      row.updated_at,
    }));
  }

  // ── PDF management ──

  async savePdf(
    consultationId: string,
    professionalId: string,
    fileName: string,
    file: Express.Multer.File,
  ): Promise<ConsultationPdf> {
    // Guard: check file was actually received
    if (!file?.buffer?.length) {
      throw new AppError(400, "Fichier PDF vide ou manquant.");
    }

    // Verify the professional owns this accepted consultation
    const { data: req, error: reqErr } = await supabaseAdmin
      .from("consultation_requests")
      .select("id")
      .eq("id", consultationId)
      .eq("professional_id", professionalId)
      .eq("status", "accepted")
      .single();

    if (reqErr || !req) {
      console.error("[savePdf] consultation lookup failed:", reqErr);
      throw new AppError(403, "Consultation introuvable ou accès refusé.");
    }

    const storagePath = `${professionalId}/${consultationId}/${Date.now()}-${fileName.replace(/[^a-zA-Z0-9.\-_]/g, "_")}.pdf`;

    console.log(`[savePdf] uploading ${file.buffer.length} bytes to bucket "${PDF_BUCKET}" at path "${storagePath}"`);

    const { error: uploadErr } = await supabaseAdmin.storage
      .from(PDF_BUCKET)
      .upload(storagePath, file.buffer, {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadErr) {
      console.error("[savePdf] storage upload error:", uploadErr);
      throw new AppError(500, "Erreur lors de l'upload du PDF. Vérifiez que le bucket 'consultation-pdfs' existe dans Supabase Storage.", uploadErr);
    }

    const { data: signedData, error: signErr } = await supabaseAdmin.storage
      .from(PDF_BUCKET)
      .createSignedUrl(storagePath, 60 * 60 * 24 * 365); // 1 year

    const storageUrl = signedData?.signedUrl ?? "";
    if (signErr || !storageUrl) {
      // Still save the record with empty URL — client can refresh
      console.error("[savePdf] signed URL error", signErr);
    }

    const { data: record, error: dbErr } = await supabaseAdmin
      .from("consultation_pdfs")
      .insert({
        consultation_request_id: consultationId,
        professional_id:         professionalId,
        file_name:               fileName,
        storage_path:            storagePath,
        storage_url:             storageUrl,
      })
      .select("*")
      .single();

    if (dbErr || !record) {
      const code = (dbErr as { code?: string })?.code;
      if (code === "42P01") {
        throw new AppError(500, "La table consultation_pdfs n'existe pas. Appliquez la migration 006.", dbErr);
      }
      console.error("[savePdf] db insert error:", dbErr);
      throw new AppError(500, "Erreur lors de la sauvegarde du PDF.", dbErr);
    }

    return {
      id:                     record.id,
      consultationRequestId:  record.consultation_request_id,
      fileName:               record.file_name,
      storageUrl:             record.storage_url,
      createdAt:              record.created_at,
    };
  }

  async listPdfs(consultationId: string, professionalId: string): Promise<ConsultationPdf[]> {
    const { data, error } = await supabaseAdmin
      .from("consultation_pdfs")
      .select("*")
      .eq("consultation_request_id", consultationId)
      .eq("professional_id", professionalId)
      .order("created_at", { ascending: false });

    if (error) {
      if ((error as { code?: string })?.code === "42P01") return [];
      throw new AppError(500, "Erreur lors de la récupération des PDFs.", error);
    }

    // Refresh signed URLs that may have expired
    const results: ConsultationPdf[] = await Promise.all(
      (data ?? []).map(async (row) => {
        let url = row.storage_url;
        if (!url) {
          const { data: sd } = await supabaseAdmin.storage
            .from(PDF_BUCKET)
            .createSignedUrl(row.storage_path, 60 * 60 * 24 * 365);
          url = sd?.signedUrl ?? "";
          if (url) {
            await supabaseAdmin
              .from("consultation_pdfs")
              .update({ storage_url: url })
              .eq("id", row.id);
          }
        }
        return {
          id:                    row.id,
          consultationRequestId: row.consultation_request_id,
          fileName:              row.file_name,
          storageUrl:            url,
          createdAt:             row.created_at,
        };
      })
    );

    return results;
  }

  async deletePdf(pdfId: string, professionalId: string): Promise<void> {
    const { data: record, error: fetchErr } = await supabaseAdmin
      .from("consultation_pdfs")
      .select("*")
      .eq("id", pdfId)
      .eq("professional_id", professionalId)
      .single();

    if (fetchErr || !record) {
      throw new AppError(404, "PDF introuvable ou accès refusé.");
    }

    // Delete from storage
    await supabaseAdmin.storage.from(PDF_BUCKET).remove([record.storage_path]);

    // Delete record
    const { error: delErr } = await supabaseAdmin
      .from("consultation_pdfs")
      .delete()
      .eq("id", pdfId);

    if (delErr) {
      throw new AppError(500, "Erreur lors de la suppression du PDF.", delErr);
    }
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
      heightCm:                data.height_cm != null ? Number(data.height_cm) : undefined,
      weightKg:                data.weight_kg != null ? Number(data.weight_kg) : undefined,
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
          id:             row.id as string,
          patientId,
          professionalId: row.professional_id as string,
          patientName,
          patientEmail,
          symptoms:       row.symptoms as string,
          locationLat:    row.patient_location_lat as number | undefined,
          locationLng:    row.patient_location_lng as number | undefined,
          status:         row.status as "pending" | "accepted" | "refused" | "cancelled",
          createdAt:      row.created_at as string,
          updatedAt:      row.updated_at as string,
        };
      })
    );

    return enriched;
  }
}

export const consultationRequestService = new ConsultationRequestService();
