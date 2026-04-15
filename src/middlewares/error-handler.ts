import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

import { reportError } from "../config/sentry";
import { AppError } from "../lib/app-error";

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  reportError(error);

  if (error instanceof ZodError) {
    res.status(400).json({
      message: "Validation échouée.",
      details: error.flatten(),
    });
    return;
  }

  if (error instanceof AppError) {
    if (error.statusCode >= 500) {
      console.error(`[AppError ${error.statusCode}] ${error.message}`, error.details ?? "");
    }
    res.status(error.statusCode).json({
      message: error.message,
      details: error.details,
    });
    return;
  }

  console.error(error);

  res.status(500).json({
    message: "Erreur interne du serveur.",
  });
};
