import type { Request, Response } from "express";

import { prescriptionService } from "../services/prescription.service";

class PharmacyController {
  async verify(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const token = typeof req.query.token === "string" ? req.query.token : "";

    if (!token) {
      res.status(400).json({ message: "Token de vérification requis." });
      return;
    }

    const prescription = await prescriptionService.verifyByToken(id, token);
    res.status(200).json({ message: "Ordonnance vérifiée.", data: prescription });
  }

  async markDispensed(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const body = req.body as Record<string, unknown>;
    const token = typeof body.token === "string" ? body.token : "";

    if (!token) {
      res.status(400).json({ message: "Token requis." });
      return;
    }

    const prescription = await prescriptionService.markDispensed(id, token);
    res.status(200).json({ message: "Ordonnance marquée comme délivrée.", data: prescription });
  }
}

export const pharmacyController = new PharmacyController();
