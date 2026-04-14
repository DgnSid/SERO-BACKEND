import type { Request, Response } from "express";

import { authService } from "../services/auth.service";

class AuthController {
  async register(req: Request, res: Response) {
    const payload = await authService.register(req.body);

    res.status(201).json({
      message: payload.session
        ? "Inscription réussie."
        : "Compte créé. Vérifie ton email puis connecte-toi pour continuer.",
      data: payload,
    });
  }

  async login(req: Request, res: Response) {
    const payload = await authService.login(req.body);

    res.status(200).json({
      message: "Connexion réussie.",
      data: payload,
    });
  }

  async forgotPassword(req: Request, res: Response) {
    await authService.forgotPassword(req.body);

    res.status(200).json({
      message: "Si cet email existe, un lien de réinitialisation vient d'être envoyé.",
    });
  }

  async resetPassword(req: Request, res: Response) {
    const payload = await authService.resetPassword(req.body);

    res.status(200).json({
      message: "Mot de passe mis à jour avec succès.",
      data: payload,
    });
  }

  async refresh(req: Request, res: Response) {
    const { refreshToken } = req.body as { refreshToken?: string };

    if (!refreshToken || typeof refreshToken !== "string") {
      res.status(400).json({ message: "refreshToken manquant." });
      return;
    }

    const payload = await authService.refresh(refreshToken);

    res.status(200).json({
      message: "Session renouvelée.",
      data: payload,
    });
  }

  async me(req: Request, res: Response) {
    const payload = await authService.getCurrentUser(req.authUser!);

    res.status(200).json({
      message: "Profil récupéré avec succès.",
      data: payload,
    });
  }
}

export const authController = new AuthController();
