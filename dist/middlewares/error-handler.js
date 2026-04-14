"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const zod_1 = require("zod");
const sentry_1 = require("../config/sentry");
const app_error_1 = require("../lib/app-error");
const errorHandler = (error, _req, res, _next) => {
    (0, sentry_1.reportError)(error);
    if (error instanceof zod_1.ZodError) {
        res.status(400).json({
            message: "Validation échouée.",
            details: error.flatten(),
        });
        return;
    }
    if (error instanceof app_error_1.AppError) {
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
exports.errorHandler = errorHandler;
