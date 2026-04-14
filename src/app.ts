import cors from "cors";
import express from "express";
import swaggerUi from "swagger-ui-express";

import { env } from "./config/env";
import { swaggerSpec } from "./config/swagger";
import { errorHandler } from "./middlewares/error-handler";
import { notFoundHandler } from "./middlewares/not-found-handler";
import { apiRouter } from "./routes";

export const app = express();

app.use(
  cors({
    origin: env.NODE_ENV === "development" ? true : env.FRONTEND_URL,
  }),
);
app.use(express.json());

app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

app.get("/", (_req, res) => {
  res.json({
    name: "SERO API",
    status: "ok",
    docs: `${env.BACKEND_PUBLIC_URL}/api/docs`,
  });
});

app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));
app.get("/api/docs.json", (_req, res) => {
  res.json(swaggerSpec);
});

app.use("/api", apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);
