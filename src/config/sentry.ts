import * as Sentry from "@sentry/node";

import { env } from "./env";

let sentryEnabled = false;

export const initSentry = () => {
  if (!env.SENTRY_DSN) {
    console.log("Sentry désactivé: aucune variable SENTRY_DSN fournie.");
    return;
  }

  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    tracesSampleRate: env.NODE_ENV === "production" ? 0.2 : 1,
  });

  sentryEnabled = true;
};

export const reportError = (error: unknown) => {
  if (sentryEnabled) {
    Sentry.captureException(error);
  }
};
