"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = void 0;
const env_1 = require("../config/env");
const supabase_1 = require("../config/supabase");
const app_error_1 = require("../lib/app-error");
const profile_service_1 = require("./profile.service");
const professional_profile_service_1 = require("./professional-profile.service");
const mapSession = (session) => {
    if (!session) {
        return null;
    }
    return {
        accessToken: session.access_token,
        refreshToken: session.refresh_token,
        expiresAt: session.expires_at ?? null,
    };
};
const mapUser = (user) => ({
    id: user.id,
    email: user.email ?? "",
    emailConfirmedAt: user.email_confirmed_at ?? null,
});
const buildFallbackProfile = (user) => {
    const metadata = user.user_metadata ?? {};
    const role = metadata.role === "professional" ? "professional" : "patient";
    const onboardingCompleted = role === "patient" || metadata.onboardingCompleted === true;
    return {
        id: user.id,
        email: user.email ?? "",
        fullName: typeof metadata.fullName === "string" ? metadata.fullName : "",
        phoneNumber: typeof metadata.phoneNumber === "string" ? metadata.phoneNumber : "",
        role,
        professionalId: typeof metadata.professionalId === "string" ? metadata.professionalId : null,
        onboardingCompleted,
        createdAt: user.created_at,
        updatedAt: user.updated_at ?? user.created_at,
    };
};
class AuthService {
    async buildAuthPayload(user, session) {
        const storedProfile = supabase_1.hasServiceRole ? await profile_service_1.profileService.getProfileByUserId(user.id) : null;
        const profile = storedProfile ?? buildFallbackProfile(user);
        const professionalProfile = profile.role === "professional" && supabase_1.hasServiceRole
            ? await professional_profile_service_1.professionalProfileService.getByUserId(user.id)
            : null;
        return {
            user: mapUser(user),
            profile: {
                ...profile,
                onboardingCompleted: profile.role === "patient" ? true : professionalProfile?.onboardingCompleted ?? false,
            },
            professionalProfile,
            session: mapSession(session),
        };
    }
    async register(input) {
        if (supabase_1.hasServiceRole) {
            const { data, error } = await supabase_1.supabaseAdmin.auth.admin.createUser({
                email: input.email,
                password: input.password,
                email_confirm: true,
                user_metadata: {
                    fullName: input.fullName,
                    phoneNumber: input.phoneNumber,
                    role: input.role,
                    professionalId: input.professionalId ?? null,
                },
            });
            if (error || !data.user) {
                throw new app_error_1.AppError(400, error?.message ?? "Impossible de créer le compte.");
            }
            await profile_service_1.profileService.upsertProfile({
                id: data.user.id,
                email: input.email,
                fullName: input.fullName,
                phoneNumber: input.phoneNumber,
                role: input.role,
                professionalId: input.professionalId ?? null,
            });
            return this.login({
                email: input.email,
                password: input.password,
            });
        }
        const { data, error } = await supabase_1.supabaseAuthClient.auth.signUp({
            email: input.email,
            password: input.password,
            options: {
                data: {
                    fullName: input.fullName,
                    phoneNumber: input.phoneNumber,
                    role: input.role,
                    professionalId: input.professionalId ?? null,
                },
            },
        });
        if (error || !data.user) {
            throw new app_error_1.AppError(400, error?.message ?? "Impossible de créer le compte.");
        }
        return this.buildAuthPayload(data.user, data.session);
    }
    async login(input) {
        const { data, error } = await supabase_1.supabaseAuthClient.auth.signInWithPassword({
            email: input.email,
            password: input.password,
        });
        if (error || !data.user || !data.session) {
            throw new app_error_1.AppError(401, "Email ou mot de passe incorrect.");
        }
        return this.buildAuthPayload(data.user, data.session);
    }
    async forgotPassword(input) {
        const { error } = await supabase_1.supabaseAuthClient.auth.resetPasswordForEmail(input.email, {
            redirectTo: env_1.env.AUTH_RESET_PASSWORD_REDIRECT_URL,
        });
        if (error) {
            throw new app_error_1.AppError(400, "Impossible d'envoyer l'email de réinitialisation.", error);
        }
    }
    async resetPassword(input) {
        const userScopedClient = (0, supabase_1.createUserScopedSupabaseClient)();
        const { error: sessionError } = await userScopedClient.auth.setSession({
            access_token: input.accessToken,
            refresh_token: input.refreshToken,
        });
        if (sessionError) {
            throw new app_error_1.AppError(400, "Le lien de réinitialisation est invalide ou expiré.", sessionError);
        }
        const { data, error } = await userScopedClient.auth.updateUser({
            password: input.newPassword,
        });
        if (error || !data.user) {
            throw new app_error_1.AppError(400, "Impossible de mettre à jour le mot de passe.", error);
        }
        return this.buildAuthPayload(data.user, null);
    }
    async refresh(refreshToken) {
        const { data, error } = await supabase_1.supabaseAuthClient.auth.refreshSession({
            refresh_token: refreshToken,
        });
        if (error || !data.session || !data.user) {
            throw new app_error_1.AppError(401, "Session expirée. Veuillez vous reconnecter.");
        }
        return this.buildAuthPayload(data.user, data.session);
    }
    async getCurrentUser(user) {
        return this.buildAuthPayload(user, null);
    }
}
exports.authService = new AuthService();
