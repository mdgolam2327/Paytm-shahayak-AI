import { env } from "./config/env.js";
import { createApp } from "./routes/app.js";
const host = env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1";
const server = createApp().listen(env.PORT, host, () =>
  console.log("Rakshak API listening on port " + env.PORT),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => server.close());
