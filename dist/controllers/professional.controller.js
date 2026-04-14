"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.professionalController = void 0;
const auth_service_1 = require("../services/auth.service");
const consultation_request_service_1 = require("../services/consultation-request.service");
const professional_profile_service_1 = require("../services/professional-profile.service");
class ProfessionalController {
    async getMyOnboarding(req, res) {
        const payload = await auth_service_1.authService.getCurrentUser(req.authUser);
        res.status(200).json({
            message: "Dossier professionnel récupéré avec succès.",
            data: payload,
        });
    }
    async submitOnboarding(req, res) {
        const files = req.files;
        const professionalProfile = await professional_profile_service_1.professionalProfileService.submitOnboarding({
            userId: req.authUser.id,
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
        const payload = await auth_service_1.authService.getCurrentUser(req.authUser);
        res.status(200).json({
            message: "Onboarding professionnel complété avec succès.",
            data: {
                ...payload,
                professionalProfile,
            },
        });
    }
    async getConsultationRequests(req, res) {
        const requests = await consultation_request_service_1.consultationRequestService.getPendingRequests(req.authUser.id);
        res.status(200).json({ message: "Demandes récupérées.", data: requests });
    }
    async getConsultations(req, res) {
        const consultations = await consultation_request_service_1.consultationRequestService.getAcceptedConsultations(req.authUser.id);
        res.status(200).json({ message: "Consultations récupérées.", data: consultations });
    }
    async acceptRequest(req, res) {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await consultation_request_service_1.consultationRequestService.accept(id, req.authUser.id);
        res.status(200).json({ message: "Demande acceptée.", data: result });
    }
    async refuseRequest(req, res) {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await consultation_request_service_1.consultationRequestService.refuse(id, req.authUser.id);
        res.status(200).json({ message: "Demande refusée.", data: result });
    }
    async getPatientDossier(req, res) {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const profile = await consultation_request_service_1.consultationRequestService.getPatientDossier(id, req.authUser.id);
        res.status(200).json({ message: "Dossier patient récupéré.", data: profile });
    }
}
exports.professionalController = new ProfessionalController();
