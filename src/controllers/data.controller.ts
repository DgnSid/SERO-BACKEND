import type { Request, Response } from "express";

import { dataService } from "../services/data.service";

class DataController {
  async getSensorData(_req: Request, res: Response) {
    const data = await dataService.getSensorData();
    res.status(200).json(data);
  }

  async getAlerts(_req: Request, res: Response) {
    const data = await dataService.getAlerts();
    res.status(200).json(data);
  }

  async getMessages(_req: Request, res: Response) {
    const data = await dataService.getMessages();
    res.status(200).json(data);
  }
}

export const dataController = new DataController();
