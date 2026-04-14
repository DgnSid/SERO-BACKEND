import path from "path";

import swaggerJSDoc from "swagger-jsdoc";

import { env } from "./env";

export const swaggerSpec = swaggerJSDoc({
  definition: {
    openapi: "3.0.3",
    info: {
      title: "SERO API",
      version: "2.0.0",
      description: "Documentation des endpoints backend SERO.",
    },
    servers: [
      {
        url: env.BACKEND_PUBLIC_URL,
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        RegisterRequest: {
          type: "object",
          required: ["fullName", "phoneNumber", "email", "password", "role"],
          properties: {
            fullName: { type: "string", example: "Jane Doe" },
            phoneNumber: { type: "string", example: "+2290102030405" },
            email: { type: "string", format: "email", example: "jane@sero.app" },
            password: { type: "string", format: "password", example: "motdepasse123" },
            role: { type: "string", enum: ["patient", "professional"], example: "patient" },
            professionalId: { type: "string", example: "RPPS-123456" },
          },
        },
        LoginRequest: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email" },
            password: { type: "string", format: "password" },
          },
        },
        ForgotPasswordRequest: {
          type: "object",
          required: ["email"],
          properties: {
            email: { type: "string", format: "email" },
          },
        },
        ResetPasswordRequest: {
          type: "object",
          required: ["accessToken", "refreshToken", "newPassword"],
          properties: {
            accessToken: { type: "string" },
            refreshToken: { type: "string" },
            newPassword: { type: "string", format: "password" },
          },
        },
        AuthResponse: {
          type: "object",
          properties: {
            message: { type: "string" },
            data: {
              type: "object",
              properties: {
                user: {
                  type: "object",
                  properties: {
                    id: { type: "string", format: "uuid" },
                    email: { type: "string", format: "email" },
                    emailConfirmedAt: { type: "string", nullable: true },
                  },
                },
                profile: {
                  type: "object",
                  nullable: true,
                  properties: {
                    id: { type: "string", format: "uuid" },
                    email: { type: "string", format: "email" },
                    fullName: { type: "string" },
                    phoneNumber: { type: "string" },
                    role: { type: "string", enum: ["patient", "professional"] },
                    professionalId: { type: "string", nullable: true },
                    createdAt: { type: "string" },
                    updatedAt: { type: "string" },
                  },
                },
                session: {
                  type: "object",
                  nullable: true,
                  properties: {
                    accessToken: { type: "string" },
                    refreshToken: { type: "string" },
                    expiresAt: { type: "number", nullable: true },
                  },
                },
              },
            },
          },
        },
        ErrorResponse: {
          type: "object",
          properties: {
            message: { type: "string" },
            details: {},
          },
        },
      },
    },
  },
  apis: [
    path.resolve(__dirname, "../routes/*.ts"),
    path.resolve(__dirname, "../routes/*.js"),
  ],
});
