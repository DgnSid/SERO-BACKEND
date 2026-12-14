# SERO API

REST API for **SERO**, a telemedicine platform that connects patients, doctors and pharmacies: teleconsultation requests, chat, medical files, and digital prescriptions that pharmacies can verify by scanning a QR code.

Front end: [DgnSid/SERO](https://github.com/DgnSid/SERO)

## Stack

- **TypeScript**, **Node.js**, **Express 5**
- **Supabase**: Postgres (data), Auth (JWT verified server-side), Storage (documents and PDFs)
- **Zod** for request validation, **Multer** for file uploads
- **Swagger / OpenAPI** docs (`swagger-jsdoc` + `swagger-ui-express`)
- **Sentry** for error monitoring

## Architecture

```
src/
  routes/        HTTP routes, one router per role (auth, patients, professionals, pharmacy)
  controllers/   request/response handling
  services/      business logic and Supabase access
  validators/    Zod schemas
  middlewares/   auth (requireAuth, requireProfessional), uploads, errors
  config/        env and Swagger config
supabase/
  migrations/    database schema
```

Requests go **routes → controllers → services**. Errors are thrown as typed `AppError`s and handled in one central error handler.

## Main features

| Area | What the API does |
|---|---|
| **Auth** | Sign-up / sign-in through Supabase; every protected route checks the Bearer token server-side |
| **Doctor onboarding** | Multipart upload of ID, diplomas, licence and professional card, validated with Zod |
| **Patients** | Profile and medical file, list of specialists, consultation requests and history |
| **Consultations** | Doctors accept or refuse requests, read the patient file, chat, attach PDFs |
| **Prescriptions** | Doctors write prescriptions linked to a consultation; patients see them in their space |
| **Pharmacy** | Public endpoints to **verify** a prescription and mark it **dispensed**, secured by a unique token embedded in the QR code (no account needed) |

All endpoints are documented at `/api/docs` once the server is running.

## Run locally

```bash
npm install
cp .env.example .env   # fill in your Supabase project values
npm run dev            # http://localhost:4000, docs at /api/docs
```

Production build:

```bash
npm run build
npm start
```

## Environment variables

See [`.env.example`](.env.example): `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `FRONTEND_URL`, `BACKEND_PUBLIC_URL`, `SENTRY_DSN` (optional).

## Author

**Sid DEGUENON**, full stack developer — [GitHub](https://github.com/DgnSid) · [LinkedIn](https://linkedin.com/in/sid-deguenon368561313)
