import type { Session, User } from "@supabase/supabase-js";

import { env } from "../config/env";
import {
  createUserScopedSupabaseClient,
  hasServiceRole,
  supabaseAdmin,
  supabaseAuthClient,
} from "../config/supabase";
import { AppError } from "../lib/app-error";
import type { AuthSessionPayload, UserRole } from "../types/auth";
import { profileService } from "./profile.service";
import { professionalProfileService } from "./professional-profile.service";

interface RegisterInput {
  fullName: string;
  phoneNumber: string;
  email: string;
  password: string;
  role: UserRole;
  professionalId?: string;
}

interface LoginInput {
  email: string;
  password: string;
}

interface ForgotPasswordInput {
  email: string;
}

interface ResetPasswordInput {
  accessToken: string;
  refreshToken: string;
  newPassword: string;
}

const mapSession = (session: Session | null): AuthSessionPayload | null => {
  if (!session) {
    return null;
  }

  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt: session.expires_at ?? null,
  };
};

const mapUser = (user: User) => ({
  id: user.id,
  email: user.email ?? "",
  emailConfirmedAt: user.email_confirmed_at ?? null,
});

const buildFallbackProfile = (user: User) => {
  const metadata = user.user_metadata ?? {};
  const role = metadata.role === "professional" ? "professional" : "patient";
  const onboardingCompleted =
    role === "patient" || metadata.onboardingCompleted === true;

  return {
    id: user.id,
    email: user.email ?? "",
    fullName: typeof metadata.fullName === "string" ? metadata.fullName : "",
    phoneNumber: typeof metadata.phoneNumber === "string" ? metadata.phoneNumber : "",
    role,
    professionalId:
      typeof metadata.professionalId === "string" ? metadata.professionalId : null,
    onboardingCompleted,
    createdAt: user.created_at,
    updatedAt: user.updated_at ?? user.created_at,
  };
};

class AuthService {
  private async buildAuthPayload(user: User, session: Session | null) {
    const storedProfile = hasServiceRole ? await profileService.getProfileByUserId(user.id) : null;
    const profile = storedProfile ?? buildFallbackProfile(user);
    const professionalProfile =
      profile.role === "professional" && hasServiceRole
        ? await professionalProfileService.getByUserId(user.id)
        : null;

    return {
      user: mapUser(user),
      profile: {
        ...profile,
        onboardingCompleted:
          profile.role === "patient" ? true : professionalProfile?.onboardingCompleted ?? false,
      },
      professionalProfile,
      session: mapSession(session),
    };
  }

  async register(input: RegisterInput) {
    if (hasServiceRole) {
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email: input.email,
        password: input.password,
        email_confirm: true,
        user_metadata: {
          fullName: input.fullName,
          phoneNumber: input.phoneNumber,
          role: input.role,
          professionalId: input.professionalId ?? null,
        },
      });

      if (error || !data.user) {
        throw new AppError(400, error?.message ?? "Impossible de créer le compte.");
      }

      await profileService.upsertProfile({
        id: data.user.id,
        email: input.email,
        fullName: input.fullName,
        phoneNumber: input.phoneNumber,
        role: input.role,
        professionalId: input.professionalId ?? null,
      });

      return this.login({
        email: input.email,
        password: input.password,
      });
    }

    const { data, error } = await supabaseAuthClient.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          fullName: input.fullName,
          phoneNumber: input.phoneNumber,
          role: input.role,
          professionalId: input.professionalId ?? null,
        },
      },
    });

    if (error || !data.user) {
      throw new AppError(400, error?.message ?? "Impossible de créer le compte.");
    }

    return this.buildAuthPayload(data.user, data.session);
  }

  async login(input: LoginInput) {
    const { data, error } = await supabaseAuthClient.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });

    if (error || !data.user || !data.session) {
      throw new AppError(401, "Email ou mot de passe incorrect.");
    }

    return this.buildAuthPayload(data.user, data.session);
  }

  async forgotPassword(input: ForgotPasswordInput) {
    const { error } = await supabaseAuthClient.auth.resetPasswordForEmail(input.email, {
      redirectTo: env.AUTH_RESET_PASSWORD_REDIRECT_URL,
    });

    if (error) {
      throw new AppError(400, "Impossible d'envoyer l'email de réinitialisation.", error);
    }
  }

  async resetPassword(input: ResetPasswordInput) {
    const userScopedClient = createUserScopedSupabaseClient();

    const { error: sessionError } = await userScopedClient.auth.setSession({
      access_token: input.accessToken,
      refresh_token: input.refreshToken,
    });

    if (sessionError) {
      throw new AppError(400, "Le lien de réinitialisation est invalide ou expiré.", sessionError);
    }

    const { data, error } = await userScopedClient.auth.updateUser({
      password: input.newPassword,
    });

    if (error || !data.user) {
      throw new AppError(400, "Impossible de mettre à jour le mot de passe.", error);
    }

    return this.buildAuthPayload(data.user, null);
  }

  async refresh(refreshToken: string) {
    const { data, error } = await supabaseAuthClient.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (error || !data.session || !data.user) {
      throw new AppError(401, "Session expirée. Veuillez vous reconnecter.");
    }

    return this.buildAuthPayload(data.user, data.session);
  }

  async getCurrentUser(user: User) {
    return this.buildAuthPayload(user, null);
  }
}

export const authService = new AuthService();
