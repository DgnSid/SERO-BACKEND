import type { Request, Response } from "express";

class HealthController {
  check(_req: Request, res: Response) {
    res.status(200).json({
      status: "ok",
      timestamp: new Date().toISOString(),
    });
  }
}

export const healthController = new HealthController();
