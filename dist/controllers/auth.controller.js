"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authController = void 0;
const auth_service_1 = require("../services/auth.service");
class AuthController {
    async register(req, res) {
        const payload = await auth_service_1.authService.register(req.body);
        res.status(201).json({
            message: payload.session
                ? "Inscription réussie."
                : "Compte créé. Vérifie ton email puis connecte-toi pour continuer.",
            data: payload,
        });
    }
    async login(req, res) {
        const payload = await auth_service_1.authService.login(req.body);
        res.status(200).json({
            message: "Connexion réussie.",
            data: payload,
        });
    }
    async forgotPassword(req, res) {
        await auth_service_1.authService.forgotPassword(req.body);
        res.status(200).json({
            message: "Si cet email existe, un lien de réinitialisation vient d'être envoyé.",
        });
    }
    async resetPassword(req, res) {
        const payload = await auth_service_1.authService.resetPassword(req.body);
        res.status(200).json({
            message: "Mot de passe mis à jour avec succès.",
            data: payload,
        });
    }
    async refresh(req, res) {
        const { refreshToken } = req.body;
        if (!refreshToken || typeof refreshToken !== "string") {
            res.status(400).json({ message: "refreshToken manquant." });
            return;
        }
        const payload = await auth_service_1.authService.refresh(refreshToken);
        res.status(200).json({
            message: "Session renouvelée.",
            data: payload,
        });
    }
    async me(req, res) {
        const payload = await auth_service_1.authService.getCurrentUser(req.authUser);
        res.status(200).json({
            message: "Profil récupéré avec succès.",
            data: payload,
        });
    }
}
exports.authController = new AuthController();
