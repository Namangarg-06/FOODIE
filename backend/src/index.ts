import http from "http";
import { app } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { initSocket } from "./utils/socket";

const server = http.createServer(app);
initSocket(server);

server.listen(env.PORT, "0.0.0.0", () => {
  console.log(`==================================================`);
  console.log(`  DINE FAST API — Food at Your Doorstep.`);
  console.log(`  Server:  http://localhost:${env.PORT}`);
  console.log(`  Swagger: http://localhost:${env.PORT}/api-docs`);
  console.log(`  Health:  http://localhost:${env.PORT}/api/v1/health`);
  console.log(`==================================================`);
});

async function shutdown() {
  console.log("Shutting down DINE FAST API gracefully...");
  await prisma.$disconnect();
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
