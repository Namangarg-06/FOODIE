const { spawn } = require("child_process");
const path = require("path");

const root = __dirname;
const bat = path.join(root, "START_DINEFAST.bat");

console.log("========================================");
console.log("  Launching DINE FAST (All 4 Apps)...");
console.log("  Customer:   http://localhost:5175");
console.log("  Restaurant: http://localhost:5173");
console.log("  Admin:      http://localhost:5174");
console.log("  Swagger:    http://localhost:5000/api-docs/");
console.log("  Live Phone: https://dine-fast.vercel.app");
console.log("========================================");

spawn("cmd.exe", ["/c", "start", "DINE FAST Launcher", "/D", root, bat], {
  stdio: "ignore",
  detached: true,
}).unref();
