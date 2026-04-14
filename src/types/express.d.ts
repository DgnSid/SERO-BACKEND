import type { User } from "@supabase/supabase-js";
import type { ProfessionalProfile, UserProfile } from "./auth";

declare global {
  namespace Express {
    interface Request {
      authUser?: User;
      userProfile?: UserProfile | null;
      professionalProfile?: ProfessionalProfile | null;
    }
  }
}

export {};
