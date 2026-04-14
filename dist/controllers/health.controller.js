"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.healthController = void 0;
class HealthController {
    check(_req, res) {
        res.status(200).json({
            status: "ok",
            timestamp: new Date().toISOString(),
        });
    }
}
exports.healthController = new HealthController();
