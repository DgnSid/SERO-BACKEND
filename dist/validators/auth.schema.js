"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPasswordSchema = exports.forgotPasswordSchema = exports.loginSchema = exports.registerSchema = void 0;
const zod_1 = require("zod");
exports.registerSchema = zod_1.z
    .object({
    fullName: zod_1.z.string().trim().min(2, "Le nom complet est requis."),
    phoneNumber: zod_1.z.string().trim().min(8, "Le numéro de téléphone est invalide."),
    email: zod_1.z.string().trim().email("Adresse email invalide."),
    password: zod_1.z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères."),
    role: zod_1.z.enum(["patient", "professional"]),
    professionalId: zod_1.z.string().trim().optional(),
})
    .superRefine((data, ctx) => {
    if (data.role === "professional" && !data.professionalId) {
        ctx.addIssue({
            code: zod_1.z.ZodIssueCode.custom,
            path: ["professionalId"],
            message: "Le numéro professionnel est requis pour un professionnel.",
        });
    }
});
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string().trim().email("Adresse email invalide."),
    password: zod_1.z.string().min(1, "Le mot de passe est requis."),
});
exports.forgotPasswordSchema = zod_1.z.object({
    email: zod_1.z.string().trim().email("Adresse email invalide."),
});
exports.resetPasswordSchema = zod_1.z.object({
    accessToken: zod_1.z.string().min(1, "Le token d'accès est requis."),
    refreshToken: zod_1.z.string().min(1, "Le token de rafraîchissement est requis."),
    newPassword: zod_1.z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères."),
});
