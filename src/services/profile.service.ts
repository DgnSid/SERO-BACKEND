import { supabaseAdmin } from "../config/supabase";
import { AppError } from "../lib/app-error";
import type { UserProfile, UserRole } from "../types/auth";

interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  phone_number: string;
  role: UserRole;
  professional_id: string | null;
  created_at: string;
  updated_at: string;
}

interface UpsertProfileInput {
  id: string;
  email: string;
  fullName: string;
  phoneNumber: string;
  role: UserRole;
  professionalId?: string | null;
}

const mapProfile = (profile: ProfileRow): UserProfile => ({
  id: profile.id,
  email: profile.email,
  fullName: profile.full_name,
  phoneNumber: profile.phone_number,
  role: profile.role,
  professionalId: profile.professional_id,
  onboardingCompleted: profile.role === "patient",
  createdAt: profile.created_at,
  updatedAt: profile.updated_at,
});

export class ProfileService {
  async upsertProfile(input: UpsertProfileInput): Promise<UserProfile> {
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .upsert(
        {
          id: input.id,
          email: input.email,
          full_name: input.fullName,
          phone_number: input.phoneNumber,
          role: input.role,
          professional_id: input.professionalId ?? null,
        },
        {
          onConflict: "id",
        },
      )
      .select("*")
      .single();

    if (error || !data) {
      throw new AppError(500, "Impossible d'enregistrer le profil utilisateur.", error);
    }

    return mapProfile(data as ProfileRow);
  }

  async getProfileByUserId(userId: string): Promise<UserProfile | null> {
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      throw new AppError(500, "Impossible de récupérer le profil utilisateur.", error);
    }

    return data ? mapProfile(data as ProfileRow) : null;
  }
}

export const profileService = new ProfileService();
