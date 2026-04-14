import { app } from "./app";
import { env } from "./config/env";
import { initSentry } from "./config/sentry";

initSentry();

app.listen(env.PORT, () => {
  console.log(`API SERO disponible sur ${env.BACKEND_PUBLIC_URL}`);
  console.log(`Swagger: ${env.BACKEND_PUBLIC_URL}/api/docs`);
});
