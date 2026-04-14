"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notFoundHandler = void 0;
const app_error_1 = require("../lib/app-error");
const notFoundHandler = (_req, _res, next) => {
    next(new app_error_1.AppError(404, "Route introuvable."));
};
exports.notFoundHandler = notFoundHandler;
