import multer from "multer";

const maxFileSize = 10 * 1024 * 1024;

export const professionalOnboardingUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxFileSize,
  },
});
