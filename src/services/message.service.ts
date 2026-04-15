import { supabaseAdmin } from "../config/supabase";
import { AppError } from "../lib/app-error";

export interface Message {
  id: string;
  senderId: string;
  content: string;
  createdAt: string;
}

class MessageService {
  /** Verify the user is a participant of the accepted consultation. Returns { patientId, professionalId }. */
  private async verifyAccess(consultationId: string, userId: string) {
    const { data, error } = await supabaseAdmin
      .from("consultation_requests")
      .select("id, patient_id, professional_id, status")
      .eq("id", consultationId)
      .single();

    if (error || !data) {
      throw new AppError(404, "Consultation introuvable.");
    }
    if (data.status !== "accepted") {
      throw new AppError(403, "Le chat n'est disponible que pour les consultations acceptées.");
    }
    if (data.patient_id !== userId && data.professional_id !== userId) {
      throw new AppError(403, "Vous n'êtes pas participant de cette consultation.");
    }

    return { patientId: data.patient_id as string, professionalId: data.professional_id as string };
  }

  async getMessages(consultationId: string, userId: string): Promise<Message[]> {
    await this.verifyAccess(consultationId, userId);

    const { data, error } = await supabaseAdmin
      .from("messages")
      .select("id, sender_id, content, created_at")
      .eq("consultation_request_id", consultationId)
      .order("created_at", { ascending: true });

    if (error) {
      if ((error as { code?: string })?.code === "42P01") return [];
      throw new AppError(500, "Impossible de récupérer les messages.", error);
    }

    return (data ?? []).map((m) => ({
      id:        m.id,
      senderId:  m.sender_id,
      content:   m.content,
      createdAt: m.created_at,
    }));
  }

  async sendMessage(consultationId: string, senderId: string, content: string): Promise<Message> {
    await this.verifyAccess(consultationId, senderId);

    const { data, error } = await supabaseAdmin
      .from("messages")
      .insert({
        consultation_request_id: consultationId,
        sender_id:               senderId,
        content:                 content.trim(),
      })
      .select("id, sender_id, content, created_at")
      .single();

    if (error || !data) {
      throw new AppError(500, "Impossible d'envoyer le message.", error);
    }

    return {
      id:        data.id,
      senderId:  data.sender_id,
      content:   data.content,
      createdAt: data.created_at,
    };
  }
}

export const messageService = new MessageService();
