import type { Express, Request, Response } from "express";

import { consultationRequestService } from "../services/consultation-request.service";
import { messageService } from "../services/message.service";
import { patientProfileService } from "../services/patient-profile.service";
import { prescriptionService } from "../services/prescription.service";

const parseJsonField = <T>(value: unknown, fallback: T): T => {
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
};

class PatientController {
  async getProfile(req: Request, res: Response) {
    const profile = await patientProfileService.get(req.authUser!.id);

    res.status(200).json({
      message: "Profil patient récupéré.",
      data: profile,
    });
  }

  async saveProfile(req: Request, res: Response) {
    const body = req.body as Record<string, unknown>;
    const files = (req.files ?? {}) as Record<string, Express.Multer.File[] | undefined>;

    const profile = await patientProfileService.save({
      userId: req.authUser!.id,
      fullName: typeof body.fullName === "string" ? body.fullName : undefined,
      dateOfBirth: typeof body.dateOfBirth === "string" ? body.dateOfBirth : undefined,
      address: typeof body.address === "string" ? body.address : undefined,
      phone: typeof body.phone === "string" ? body.phone : undefined,
      heightCm: body.heightCm != null ? Number(body.heightCm) : undefined,
      weightKg: body.weightKg != null ? Number(body.weightKg) : undefined,
      identityDocumentUrl:
        typeof body.identityDocumentUrl === "string" ? body.identityDocumentUrl : undefined,
      emergencyContacts: parseJsonField(body.emergencyContacts, []),
      pastIllnesses: typeof body.pastIllnesses === "string" ? body.pastIllnesses : undefined,
      previousHospitalizations:
        typeof body.previousHospitalizations === "string"
          ? body.previousHospitalizations
          : undefined,
      surgeries: typeof body.surgeries === "string" ? body.surgeries : undefined,
      familyIllnesses:
        typeof body.familyIllnesses === "string" ? body.familyIllnesses : undefined,
      currentMedications: parseJsonField(body.currentMedications, []),
      supplements: typeof body.supplements === "string" ? body.supplements : undefined,
      drugAllergies: typeof body.drugAllergies === "string" ? body.drugAllergies : undefined,
      foodAllergies: typeof body.foodAllergies === "string" ? body.foodAllergies : undefined,
      knownReactions: typeof body.knownReactions === "string" ? body.knownReactions : undefined,
      medicalFiles: parseJsonField(body.medicalFiles, []),
      vaccinations: parseJsonField(body.vaccinations, []),
      currentSymptoms:
        typeof body.currentSymptoms === "string" ? body.currentSymptoms : undefined,
      symptomsSince: typeof body.symptomsSince === "string" ? body.symptomsSince : undefined,
      symptomsSeverity:
        typeof body.symptomsSeverity === "string" ? body.symptomsSeverity : undefined,
      insuranceInfo: typeof body.insuranceInfo === "string" ? body.insuranceInfo : undefined,
      referralLetterUrl:
        typeof body.referralLetterUrl === "string" ? body.referralLetterUrl : undefined,
      consentDocumentUrl:
        typeof body.consentDocumentUrl === "string" ? body.consentDocumentUrl : undefined,
      files: {
        identityDocument: files.identityDocument?.[0],
        referralLetter: files.referralLetter?.[0],
        consentDocument: files.consentDocument?.[0],
        medicalFile: files.medicalFile?.[0],
        medicalFileLabel:
          typeof body.medicalFileLabel === "string" ? body.medicalFileLabel : undefined,
      },
    });

    res.status(200).json({
      message: "Profil patient sauvegardé.",
      data: profile,
    });
  }

  async getSpecialists(_req: Request, res: Response) {
    const specialists = await patientProfileService.getSpecialists();

    res.status(200).json({
      message: "Spécialistes récupérés.",
      data: specialists,
    });
  }

  async sendConsultationRequest(req: Request, res: Response) {
    const body = req.body as Record<string, unknown>;

    if (!body.professionalId || typeof body.professionalId !== "string") {
      res.status(400).json({ message: "professionalId requis." });
      return;
    }
    if (!body.symptoms || typeof body.symptoms !== "string") {
      res.status(400).json({ message: "symptoms requis." });
      return;
    }

    const result = await consultationRequestService.send({
      patientId: req.authUser!.id,
      professionalId: body.professionalId,
      symptoms: body.symptoms,
      lat: typeof body.lat === "number" ? body.lat : undefined,
      lng: typeof body.lng === "number" ? body.lng : undefined,
    });

    res.status(201).json({
      message: "Demande de consultation envoyée.",
      data: result,
    });
  }

  async cancelConsultationRequest(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await consultationRequestService.cancelRequest(id, req.authUser!.id);
    res.status(200).json({ message: "Demande annulée.", data: result });
  }

  async getConsultationHistory(req: Request, res: Response) {
    const history = await consultationRequestService.getPatientHistory(req.authUser!.id);
    res.status(200).json({ message: "Historique récupéré.", data: history });
  }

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

  async getPrescriptions(req: Request, res: Response) {
    const prescriptions = await prescriptionService.listForPatient(req.authUser!.id);
    res.status(200).json({ message: "Ordonnances récupérées.", data: prescriptions });
  }
}

export const patientController = new PatientController();
