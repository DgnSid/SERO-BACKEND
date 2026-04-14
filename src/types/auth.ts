export type UserRole = "patient" | "professional";

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phoneNumber: string;
  role: UserRole;
  professionalId: string | null;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSessionPayload {
  accessToken: string;
  refreshToken: string;
  expiresAt: number | null;
}

export interface ProfessionalProfile {
  userId: string;
  identityDocumentPath: string;
  officialFullName: string;
  birthDate: string;
  birthPlace: string;
  professionalPhotoPath: string;
  medicalDegreePath: string;
  specialtyDegreePath: string | null;
  trainingCertificatePath: string;
  medicalOrderNumber: string | null;
  practiceLicensePath: string;
  professionalCardPath: string;
  hospitalName: string;
  workplaceAddress: string;
  departmentName: string;
  jobTitle: string;
  professionalPhone: string;
  professionalEmail: string;
  whatsappNumber: string;
  onboardingCompleted: boolean;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
