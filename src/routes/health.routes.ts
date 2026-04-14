import { Router } from "express";

import { healthController } from "../controllers/health.controller";

const healthRouter = Router();

/**
 * @openapi
 * /api/health:
 *   get:
 *     tags:
 *       - Health
 *     summary: Vérifie que l'API fonctionne.
 *     responses:
 *       200:
 *         description: API disponible.
 */
healthRouter.get("/", (req, res) => healthController.check(req, res));

export { healthRouter };
