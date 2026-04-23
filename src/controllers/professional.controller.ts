import type { Express, Request, Response } from "express";

import { authService } from "../services/auth.service";
import { consultationRequestService } from "../services/consultation-request.service";
import { messageService } from "../services/message.service";
import { prescriptionService } from "../services/prescription.service";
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

  // ── PDF management ──

  async savePdf(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const files = req.files as Record<string, Express.Multer.File[]>;
    const file = files?.pdfFile?.[0];
    if (!file) {
      res.status(400).json({ message: "Fichier PDF manquant." });
      return;
    }
    const fileName = typeof req.body?.fileName === "string" ? req.body.fileName : "dossier-patient";
    const record = await consultationRequestService.savePdf(id, req.authUser!.id, fileName, file);
    res.status(201).json({ message: "PDF sauvegardé.", data: record });
  }

  async listPdfs(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const pdfs = await consultationRequestService.listPdfs(id, req.authUser!.id);
    res.status(200).json({ message: "PDFs récupérés.", data: pdfs });
  }

  async deletePdf(req: Request, res: Response) {
    const pdfId = Array.isArray(req.params.pdfId) ? req.params.pdfId[0] : req.params.pdfId;
    await consultationRequestService.deletePdf(pdfId, req.authUser!.id);
    res.status(200).json({ message: "PDF supprimé." });
  }

  // ── Chat ──

  async getMessages(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const messages = await messageService.getMessages(id, req.authUser!.id);
    res.status(200).json({ message: "Messages récupérés.", data: messages });
  }

  async sendMessage(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const body = req.body as Record<string, unknown>;
    if (!body.content || typeof body.content !== "string" || !body.content.trim()) {
      res.status(400).json({ message: "Contenu du message requis." });
      return;
    }
    const msg = await messageService.sendMessage(id, req.authUser!.id, body.content);
    res.status(201).json({ message: "Message envoyé.", data: msg });
  }

  // ── Prescriptions ──

  async createPrescription(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const body = req.body as Record<string, unknown>;

    const parseJsonField = <T>(value: unknown, fallback: T): T => {
      if (typeof value === "string") {
        try { return JSON.parse(value) as T; } catch { return fallback; }
      }
      if (Array.isArray(value)) return value as unknown as T;
      return fallback;
    };

    const prescription = await prescriptionService.create({
      consultationRequestId:    id,
      professionalId:           req.authUser!.id,
      patientId:                typeof body.patientId === "string" ? body.patientId : "",
      patientName:              typeof body.patientName === "string" ? body.patientName : "",
      patientDob:               typeof body.patientDob === "string" ? body.patientDob : undefined,
      professionalName:         typeof body.professionalName === "string" ? body.professionalName : "",
      professionalSpecialty:    typeof body.professionalSpecialty === "string" ? body.professionalSpecialty : "",
      professionalOrderNumber:  typeof body.professionalOrderNumber === "string" ? body.professionalOrderNumber : "",
      professionalWorkplace:    typeof body.professionalWorkplace === "string" ? body.professionalWorkplace : "",
      medications:              parseJsonField(body.medications, []),
      notes:                    typeof body.notes === "string" ? body.notes : undefined,
    });

    res.status(201).json({ message: "Ordonnance créée.", data: prescription });
  }

  async listPrescriptions(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const prescriptions = await prescriptionService.list(id, req.authUser!.id);
    res.status(200).json({ message: "Ordonnances récupérées.", data: prescriptions });
  }

  async deletePrescription(req: Request, res: Response) {
    const prescriptionId = Array.isArray(req.params.prescriptionId)
      ? req.params.prescriptionId[0]
      : req.params.prescriptionId;
    await prescriptionService.delete(prescriptionId, req.authUser!.id);
    res.status(200).json({ message: "Ordonnance supprimée." });
  }
}

export const professionalController = new ProfessionalController();
