"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const async_handler_1 = require("../lib/async-handler");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const validate_middleware_1 = require("../middlewares/validate.middleware");
const auth_schema_1 = require("../validators/auth.schema");
const authRouter = (0, express_1.Router)();
exports.authRouter = authRouter;
/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Inscrit un nouvel utilisateur.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *     responses:
 *       201:
 *         description: Utilisateur créé et connecté.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       400:
 *         description: Requête invalide.
 */
authRouter.post("/register", (0, validate_middleware_1.validate)(auth_schema_1.registerSchema), (0, async_handler_1.asyncHandler)((req, res) => auth_controller_1.authController.register(req, res)));
/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Connecte un utilisateur avec email et mot de passe.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Connexion réussie.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       401:
 *         description: Identifiants invalides.
 */
authRouter.post("/login", (0, validate_middleware_1.validate)(auth_schema_1.loginSchema), (0, async_handler_1.asyncHandler)((req, res) => auth_controller_1.authController.login(req, res)));
/**
 * @openapi
 * /api/auth/forgot-password:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Envoie un email de réinitialisation du mot de passe.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ForgotPasswordRequest'
 *     responses:
 *       200:
 *         description: Email de réinitialisation demandé.
 */
authRouter.post("/forgot-password", (0, validate_middleware_1.validate)(auth_schema_1.forgotPasswordSchema), (0, async_handler_1.asyncHandler)((req, res) => auth_controller_1.authController.forgotPassword(req, res)));
/**
 * @openapi
 * /api/auth/reset-password:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Met à jour le mot de passe via les tokens de récupération Supabase.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ResetPasswordRequest'
 *     responses:
 *       200:
 *         description: Mot de passe réinitialisé.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 */
authRouter.post("/reset-password", (0, validate_middleware_1.validate)(auth_schema_1.resetPasswordSchema), (0, async_handler_1.asyncHandler)((req, res) => auth_controller_1.authController.resetPassword(req, res)));
/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     tags:
 *       - Auth
 *     summary: Récupère l'utilisateur actuellement connecté.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profil courant.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *       401:
 *         description: Non authentifié.
 */
authRouter.post("/refresh", (0, async_handler_1.asyncHandler)((req, res) => auth_controller_1.authController.refresh(req, res)));
authRouter.get("/me", auth_middleware_1.requireAuth, (0, async_handler_1.asyncHandler)((req, res) => auth_controller_1.authController.me(req, res)));
