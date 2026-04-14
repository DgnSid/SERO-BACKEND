"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const env_1 = require("./config/env");
const sentry_1 = require("./config/sentry");
(0, sentry_1.initSentry)();
app_1.app.listen(env_1.env.PORT, () => {
    console.log(`API SERO disponible sur ${env_1.env.BACKEND_PUBLIC_URL}`);
    console.log(`Swagger: ${env_1.env.BACKEND_PUBLIC_URL}/api/docs`);
});
