import dotenv from "dotenv";

dotenv.config();

const requiredKeys = [
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  "FRONTEND_URL",
] as const;

const missingKeys = requiredKeys.filter((key) => !process.env[key]);

if (missingKeys.length > 0) {
  throw new Error(`Variables d'environnement manquantes: ${missingKeys.join(", ")}`);
}

const port = Number(process.env.PORT ?? 4000);
const backendPublicUrl = process.env.BACKEND_PUBLIC_URL ?? `http://localhost:${port}`;
const frontendUrl = process.env.FRONTEND_URL as string;

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  PORT: Number.isNaN(port) ? 4000 : port,
  BACKEND_PUBLIC_URL: backendPublicUrl,
  FRONTEND_URL: frontendUrl,
  AUTH_RESET_PASSWORD_REDIRECT_URL:
    process.env.AUTH_RESET_PASSWORD_REDIRECT_URL ?? `${frontendUrl}/reset-password`,
  SUPABASE_URL: process.env.SUPABASE_URL as string,
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY as string,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  SENTRY_DSN: process.env.SENTRY_DSN ?? "",
} as const;
