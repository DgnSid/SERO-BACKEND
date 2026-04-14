"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const env_1 = require("./config/env");
const swagger_1 = require("./config/swagger");
const error_handler_1 = require("./middlewares/error-handler");
const not_found_handler_1 = require("./middlewares/not-found-handler");
const routes_1 = require("./routes");
exports.app = (0, express_1.default)();
exports.app.use((0, cors_1.default)({
    origin: env_1.env.NODE_ENV === "development" ? true : env_1.env.FRONTEND_URL,
}));
exports.app.use(express_1.default.json());
exports.app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    next();
});
exports.app.get("/", (_req, res) => {
    res.json({
        name: "SERO API",
        status: "ok",
        docs: `${env_1.env.BACKEND_PUBLIC_URL}/api/docs`,
    });
});
exports.app.use("/api/docs", swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(swagger_1.swaggerSpec, { explorer: true }));
exports.app.get("/api/docs.json", (_req, res) => {
    res.json(swagger_1.swaggerSpec);
});
exports.app.use("/api", routes_1.apiRouter);
exports.app.use(not_found_handler_1.notFoundHandler);
exports.app.use(error_handler_1.errorHandler);
