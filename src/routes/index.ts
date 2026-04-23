import { Router } from "express";

import { authRouter } from "./auth.routes";
import { dataRouter } from "./data.routes";
import { healthRouter } from "./health.routes";
import { patientRouter } from "./patient.routes";
import { pharmacyRouter } from "./pharmacy.routes";
import { professionalRouter } from "./professional.routes";

const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/professionals", professionalRouter);
apiRouter.use("/patients", patientRouter);
apiRouter.use("/pharmacy", pharmacyRouter);
apiRouter.use("/", dataRouter);

export { apiRouter };
