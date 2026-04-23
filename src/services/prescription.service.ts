import crypto from "crypto";

import { supabaseAdmin } from "../config/supabase";
import { AppError } from "../lib/app-error";

export interface MedicationEntry {
  name: string;
  dosage: string;
  duration: string;
  instructions?: string;
}

export interface CreatePrescriptionInput {
  consultationRequestId: string;
  professionalId: string;
  patientId: string;
  patientName: string;
  patientDob?: string;
  professionalName: string;
  professionalSpecialty: string;
  professionalOrderNumber: string;
  professionalWorkplace: string;
  medications: MedicationEntry[];
  notes?: string;
}

export interface Prescription {
  id: string;
  consultationRequestId: string;
  professionalId: string;
  patientId: string;
  patientName: string;
  patientDob?: string;
  professionalName: string;
  professionalSpecialty: string;
  professionalOrderNumber: string;
  professionalWorkplace: string;
  medications: MedicationEntry[];
  notes?: string;
  verifyToken: string;
  dispensed: boolean;
  issuedAt: string;
  createdAt: string;
}

class PrescriptionService {
  private mapRow(row: Record<string, unknown>): Prescription {
    return {
      id:                       row.id as string,
      consultationRequestId:    row.consultation_request_id as string,
      professionalId:           row.professional_id as string,
      patientId:                row.patient_id as string,
      patientName:              row.patient_name as string,
      patientDob:               row.patient_dob as string | undefined,
      professionalName:         row.professional_name as string,
      professionalSpecialty:    row.professional_specialty as string,
      professionalOrderNumber:  row.professional_order_number as string,
      professionalWorkplace:    row.professional_workplace as string,
      medications:              (row.medications as MedicationEntry[]) ?? [],
      notes:                    row.notes as string | undefined,
      verifyToken:              row.verify_token as string,
      dispensed:                row.dispensed as boolean,
      issuedAt:                 row.issued_at as string,
      createdAt:                row.created_at as string,
    };
  }

  async create(input: CreatePrescriptionInput): Promise<Prescription> {
    // Verify professional owns this accepted consultation
    const { data: consult, error: consultErr } = await supabaseAdmin
      .from("consultation_requests")
      .select("id, patient_id")
      .eq("id", input.consultationRequestId)
      .eq("professional_id", input.professionalId)
      .eq("status", "accepted")
      .single();

    if (consultErr || !consult) {
      throw new AppError(403, "Consultation introuvable ou accès refusé.");
    }

    const verifyToken = crypto.randomBytes(32).toString("hex");

    const { data, error } = await supabaseAdmin
      .from("prescriptions")
      .insert({
        consultation_request_id:  input.consultationRequestId,
        professional_id:          input.professionalId,
        patient_id:               input.patientId,
        patient_name:             input.patientName,
        patient_dob:              input.patientDob ?? null,
        professional_name:        input.professionalName,
        professional_specialty:   input.professionalSpecialty,
        professional_order_number: input.professionalOrderNumber,
        professional_workplace:   input.professionalWorkplace,
        medications:              input.medications,
        notes:                    input.notes ?? null,
        verify_token:             verifyToken,
      })
      .select("*")
      .single();

    if (error || !data) {
      if ((error as { code?: string })?.code === "42P01") {
        throw new AppError(503, "La table prescriptions n'existe pas encore. Appliquez la migration 009.");
      }
      throw new AppError(500, "Impossible de créer l'ordonnance.", error);
    }

    return this.mapRow(data as Record<string, unknown>);
  }

  async list(consultationRequestId: string, professionalId: string): Promise<Prescription[]> {
    const { data, error } = await supabaseAdmin
      .from("prescriptions")
      .select("*")
      .eq("consultation_request_id", consultationRequestId)
      .eq("professional_id", professionalId)
      .order("created_at", { ascending: false });

    if (error) {
      if ((error as { code?: string })?.code === "42P01") return [];
      throw new AppError(500, "Impossible de récupérer les ordonnances.", error);
    }

    return (data ?? []).map((row) => this.mapRow(row as Record<string, unknown>));
  }

  async delete(prescriptionId: string, professionalId: string): Promise<void> {
    const { error } = await supabaseAdmin
      .from("prescriptions")
      .delete()
      .eq("id", prescriptionId)
      .eq("professional_id", professionalId);

    if (error) {
      throw new AppError(500, "Impossible de supprimer l'ordonnance.", error);
    }
  }

  async listForPatient(patientId: string): Promise<Prescription[]> {
    const { data, error } = await supabaseAdmin
      .from("prescriptions")
      .select("*")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false });

    if (error) {
      if ((error as { code?: string })?.code === "42P01") return [];
      throw new AppError(500, "Impossible de récupérer les ordonnances.", error);
    }

    return (data ?? []).map((row) => this.mapRow(row as Record<string, unknown>));
  }

  async verifyByToken(prescriptionId: string, token: string): Promise<Prescription> {
    const { data, error } = await supabaseAdmin
      .from("prescriptions")
      .select("*")
      .eq("id", prescriptionId)
      .eq("verify_token", token)
      .single();

    if (error || !data) {
      throw new AppError(404, "Ordonnance introuvable ou token invalide.");
    }

    return this.mapRow(data as Record<string, unknown>);
  }

  async markDispensed(prescriptionId: string, token: string): Promise<Prescription> {
    const { data, error } = await supabaseAdmin
      .from("prescriptions")
      .update({ dispensed: true })
      .eq("id", prescriptionId)
      .eq("verify_token", token)
      .select("*")
      .single();

    if (error || !data) {
      throw new AppError(400, "Impossible de marquer comme délivré.", error);
    }

    return this.mapRow(data as Record<string, unknown>);
  }
}

export const prescriptionService = new PrescriptionService();
