import type { NextFunction, Request, Response } from "express";
import type { ZodTypeAny } from "zod";

import { AppError } from "../lib/app-error";

type RequestProperty = "body" | "query" | "params";

export const validate =
  (schema: ZodTypeAny, property: RequestProperty = "body") =>
  (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[property]);

    if (!result.success) {
      next(new AppError(400, "Validation échouée.", result.error.flatten()));
      return;
    }

    (req as Request & Record<RequestProperty, unknown>)[property] = result.data;
    next();
  };
