"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dataRouter = void 0;
const express_1 = require("express");
const data_controller_1 = require("../controllers/data.controller");
const async_handler_1 = require("../lib/async-handler");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const dataRouter = (0, express_1.Router)();
exports.dataRouter = dataRouter;
dataRouter.use(auth_middleware_1.requireAuth);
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
dataRouter.get("/sensor-data", (0, async_handler_1.asyncHandler)((req, res) => data_controller_1.dataController.getSensorData(req, res)));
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
dataRouter.get("/alerts", (0, async_handler_1.asyncHandler)((req, res) => data_controller_1.dataController.getAlerts(req, res)));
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
dataRouter.get("/messages", (0, async_handler_1.asyncHandler)((req, res) => data_controller_1.dataController.getMessages(req, res)));
