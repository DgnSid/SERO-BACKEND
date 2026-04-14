import { z } from "zod";

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Le nom complet est requis."),
    phoneNumber: z.string().trim().min(8, "Le numéro de téléphone est invalide."),
    email: z.string().trim().email("Adresse email invalide."),
    password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères."),
    role: z.enum(["patient", "professional"]),
    professionalId: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "professional" && !data.professionalId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["professionalId"],
        message: "Le numéro professionnel est requis pour un professionnel.",
      });
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Adresse email invalide."),
  password: z.string().min(1, "Le mot de passe est requis."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Adresse email invalide."),
});

export const resetPasswordSchema = z.object({
  accessToken: z.string().min(1, "Le token d'accès est requis."),
  refreshToken: z.string().min(1, "Le token de rafraîchissement est requis."),
  newPassword: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères."),
});
