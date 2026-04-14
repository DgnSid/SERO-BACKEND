"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dataController = void 0;
const data_service_1 = require("../services/data.service");
class DataController {
    async getSensorData(_req, res) {
        const data = await data_service_1.dataService.getSensorData();
        res.status(200).json(data);
    }
    async getAlerts(_req, res) {
        const data = await data_service_1.dataService.getAlerts();
        res.status(200).json(data);
    }
    async getMessages(_req, res) {
        const data = await data_service_1.dataService.getMessages();
        res.status(200).json(data);
    }
}
exports.dataController = new DataController();
