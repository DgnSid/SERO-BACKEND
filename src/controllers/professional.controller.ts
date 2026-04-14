import type { Express, Request, Response } from "express";

import { authService } from "../services/auth.service";
import { consultationRequestService } from "../services/consultation-request.service";
import { professionalProfileService } from "../services/professional-profile.service";

class ProfessionalController {
  async getMyOnboarding(req: Request, res: Response) {
    const payload = await authService.getCurrentUser(req.authUser!);

    res.status(200).json({
      message: "Dossier professionnel récupéré avec succès.",
      data: payload,
    });
  }

  async submitOnboarding(req: Request, res: Response) {
    const files = req.files as Record<string, Express.Multer.File[]>;

    const professionalProfile = await professionalProfileService.submitOnboarding({
      userId: req.authUser!.id,
      officialFullName: req.body.officialFullName,
      birthDate: req.body.birthDate,
      birthPlace: req.body.birthPlace,
      medicalOrderNumber: req.body.medicalOrderNumber,
      hospitalName: req.body.hospitalName,
      workplaceAddress: req.body.workplaceAddress,
      departmentName: req.body.departmentName,
      jobTitle: req.body.jobTitle,
      professionalPhone: req.body.professionalPhone,
      professionalEmail: req.body.professionalEmail,
      whatsappNumber: req.body.whatsappNumber,
      files: {
        identityDocument: files.identityDocument?.[0],
        professionalPhoto: files.professionalPhoto?.[0],
        medicalDegree: files.medicalDegree?.[0],
        specialtyDegree: files.specialtyDegree?.[0],
        trainingCertificate: files.trainingCertificate?.[0],
        practiceLicense: files.practiceLicense?.[0],
        professionalCard: files.professionalCard?.[0],
      },
    });

    const payload = await authService.getCurrentUser(req.authUser!);

    res.status(200).json({
      message: "Onboarding professionnel complété avec succès.",
      data: {
        ...payload,
        professionalProfile,
      },
    });
  }
  async getConsultationRequests(req: Request, res: Response) {
    const requests = await consultationRequestService.getPendingRequests(req.authUser!.id);
    res.status(200).json({ message: "Demandes récupérées.", data: requests });
  }

  async getConsultations(req: Request, res: Response) {
    const consultations = await consultationRequestService.getAcceptedConsultations(req.authUser!.id);
    res.status(200).json({ message: "Consultations récupérées.", data: consultations });
  }

  async acceptRequest(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await consultationRequestService.accept(id, req.authUser!.id);
    res.status(200).json({ message: "Demande acceptée.", data: result });
  }

  async refuseRequest(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await consultationRequestService.refuse(id, req.authUser!.id);
    res.status(200).json({ message: "Demande refusée.", data: result });
  }

  async getPatientDossier(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const profile = await consultationRequestService.getPatientDossier(
      id,
      req.authUser!.id,
    );
    res.status(200).json({ message: "Dossier patient récupéré.", data: profile });
  }
}

export const professionalController = new ProfessionalController();
