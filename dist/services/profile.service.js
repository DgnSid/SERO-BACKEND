"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.profileService = exports.ProfileService = void 0;
const supabase_1 = require("../config/supabase");
const app_error_1 = require("../lib/app-error");
const mapProfile = (profile) => ({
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
class ProfileService {
    async upsertProfile(input) {
        const { data, error } = await supabase_1.supabaseAdmin
            .from("profiles")
            .upsert({
            id: input.id,
            email: input.email,
            full_name: input.fullName,
            phone_number: input.phoneNumber,
            role: input.role,
            professional_id: input.professionalId ?? null,
        }, {
            onConflict: "id",
        })
            .select("*")
            .single();
        if (error || !data) {
            throw new app_error_1.AppError(500, "Impossible d'enregistrer le profil utilisateur.", error);
        }
        return mapProfile(data);
    }
    async getProfileByUserId(userId) {
        const { data, error } = await supabase_1.supabaseAdmin
            .from("profiles")
            .select("*")
            .eq("id", userId)
            .maybeSingle();
        if (error) {
            throw new app_error_1.AppError(500, "Impossible de récupérer le profil utilisateur.", error);
        }
        return data ? mapProfile(data) : null;
    }
}
exports.ProfileService = ProfileService;
exports.profileService = new ProfileService();
