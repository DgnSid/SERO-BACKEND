"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = void 0;
const app_error_1 = require("../lib/app-error");
const validate = (schema, property = "body") => (req, _res, next) => {
    const result = schema.safeParse(req[property]);
    if (!result.success) {
        next(new app_error_1.AppError(400, "Validation échouée.", result.error.flatten()));
        return;
    }
    req[property] = result.data;
    next();
};
exports.validate = validate;
