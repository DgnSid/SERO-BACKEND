import type { NextFunction, Request, Response } from "express";

import { AppError } from "../lib/app-error";

export const notFoundHandler = (_req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(404, "Route introuvable."));
};
