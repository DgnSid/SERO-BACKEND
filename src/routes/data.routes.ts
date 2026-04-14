import { Router } from "express";

import { dataController } from "../controllers/data.controller";
import { asyncHandler } from "../lib/async-handler";
import { requireAuth } from "../middlewares/auth.middleware";

const dataRouter = Router();

dataRouter.use(requireAuth);

/**
 * @openapi
 * /api/sensor-data:
 *   get:
 *     tags:
 *       - Data
 *     summary: Récupère les données capteurs.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des données capteurs.
 *       401:
 *         description: Non authentifié.
 */
dataRouter.get("/sensor-data", asyncHandler((req, res) => dataController.getSensorData(req, res)));

/**
 * @openapi
 * /api/alerts:
 *   get:
 *     tags:
 *       - Data
 *     summary: Récupère les alertes.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des alertes.
 */
dataRouter.get("/alerts", asyncHandler((req, res) => dataController.getAlerts(req, res)));

/**
 * @openapi
 * /api/messages:
 *   get:
 *     tags:
 *       - Data
 *     summary: Récupère les messages.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des messages.
 */
dataRouter.get("/messages", asyncHandler((req, res) => dataController.getMessages(req, res)));

export { dataRouter };
