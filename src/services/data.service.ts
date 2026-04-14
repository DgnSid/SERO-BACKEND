import { supabaseAdmin } from "../config/supabase";
import { AppError } from "../lib/app-error";

class DataService {
  async getSensorData() {
    const { data, error } = await supabaseAdmin
      .from("capteurs")
      .select("*")
      .order("timestamp", { ascending: false });

    if (error) {
      throw new AppError(500, "Impossible de récupérer les données capteurs.", error);
    }

    return data;
  }

  async getAlerts() {
    const { data, error } = await supabaseAdmin
      .from("alertes")
      .select("*")
      .order("timestamp", { ascending: false });

    if (error) {
      throw new AppError(500, "Impossible de récupérer les alertes.", error);
    }

    return data;
  }

  async getMessages() {
    const { data, error } = await supabaseAdmin
      .from("messages")
      .select("*")
      .order("timestamp", { ascending: false });

    if (error) {
      throw new AppError(500, "Impossible de récupérer les messages.", error);
    }

    return data;
  }
}

export const dataService = new DataService();
