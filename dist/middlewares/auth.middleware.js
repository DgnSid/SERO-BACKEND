"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireProfessional = exports.requireAuth = void 0;
const supabase_1 = require("../config/supabase");
const app_error_1 = require("../lib/app-error");
const async_handler_1 = require("../lib/async-handler");
const profile_service_1 = require("../services/profile.service");
exports.requireAuth = (0, async_handler_1.asyncHandler)(async (req, _res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
        throw new app_error_1.AppError(401, "Token d'authentification manquant.");
    }
    const token = authHeader.replace("Bearer ", "").trim();
    let data;
    let error;
    try {
        ({ data, error } = await supabase_1.supabaseAuthClient.auth.getUser(token));
    }
    catch (networkError) {
        throw new app_error_1.AppError(503, "Le service d'authentification est temporairement indisponible. Réessayez dans quelques instants.");
    }
    if (error) {
        const isNetworkError = error.message?.toLowerCase().includes("fetch") ||
            error.message?.toLowerCase().includes("network") ||
            error.message?.toLowerCase().includes("timeout") ||
            error.status === 0;
        if (isNetworkError) {
            throw new app_error_1.AppError(503, "Le service d'authentification est temporairement indisponible. Réessayez dans quelques instants.");
        }
        throw new app_error_1.AppError(401, "Token d'authentification invalide ou expiré.");
    }
    if (!data.user) {
        throw new app_error_1.AppError(401, "Token d'authentification invalide ou expiré.");
    }
    req.authUser = data.user;
    if (supabase_1.hasServiceRole) {
        req.userProfile = await profile_service_1.profileService.getProfileByUserId(data.user.id);
    }
    else {
        const metadata = data.user.user_metadata ?? {};
        const role = metadata.role === "professional" ? "professional" : "patient";
        req.userProfile = {
            id: data.user.id,
            email: data.user.email ?? "",
            fullName: typeof metadata.fullName === "string" ? metadata.fullName : "",
            phoneNumber: typeof metadata.phoneNumber === "string" ? metadata.phoneNumber : "",
            role,
            professionalId: typeof metadata.professionalId === "string" ? metadata.professionalId : null,
            onboardingCompleted: role === "patient",
            createdAt: data.user.created_at,
            updatedAt: data.user.updated_at ?? data.user.created_at,
        };
    }
    next();
});
exports.requireProfessional = (0, async_handler_1.asyncHandler)(async (req, _res, next) => {
    if (!req.userProfile || req.userProfile.role !== "professional") {
        throw new app_error_1.AppError(403, "Cette ressource est réservée aux professionnels.");
    }
    next();
});
