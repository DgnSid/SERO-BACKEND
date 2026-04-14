"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dataService = void 0;
const supabase_1 = require("../config/supabase");
const app_error_1 = require("../lib/app-error");
class DataService {
    async getSensorData() {
        const { data, error } = await supabase_1.supabaseAdmin
            .from("capteurs")
            .select("*")
            .order("timestamp", { ascending: false });
        if (error) {
            throw new app_error_1.AppError(500, "Impossible de récupérer les données capteurs.", error);
        }
        return data;
    }
    async getAlerts() {
        const { data, error } = await supabase_1.supabaseAdmin
            .from("alertes")
            .select("*")
            .order("timestamp", { ascending: false });
        if (error) {
            throw new app_error_1.AppError(500, "Impossible de récupérer les alertes.", error);
        }
        return data;
    }
    async getMessages() {
        const { data, error } = await supabase_1.supabaseAdmin
            .from("messages")
            .select("*")
            .order("timestamp", { ascending: false });
        if (error) {
            throw new app_error_1.AppError(500, "Impossible de récupérer les messages.", error);
        }
        return data;
    }
}
exports.dataService = new DataService();
