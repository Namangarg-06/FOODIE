const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

const root = __dirname;
const nodeBin = process.execPath;

const apps = [
  {
    name: "API (5000)",
    cwd: path.join(root, "backend"),
    entry: path.join(root, "backend", "node_modules", "tsx", "dist", "cli.mjs"),
    args: ["src/index.ts"],
  },
  {
    name: "Customer (5175)",
    cwd: path.join(root, "customer-web"),
    entry: path.join(root, "customer-web", "node_modules", "vite", "bin", "vite.js"),
    args: ["--port", "5175"],
  },
  {
    name: "Restaurant (5173)",
    cwd: path.join(root, "restaurant-web"),
    entry: path.join(root, "restaurant-web", "node_modules", "vite", "bin", "vite.js"),
    args: ["--port", "5173"],
  },
  {
    name: "Admin (5174)",
    cwd: path.join(root, "admin-web"),
    entry: path.join(root, "admin-web", "node_modules", "vite", "bin", "vite.js"),
    args: ["--port", "5174"],
  },
  {
    name: "Delivery Rider (5176)",
    cwd: path.join(root, "delivery-web"),
    entry: path.join(root, "delivery-web", "node_modules", "vite", "bin", "vite.js"),
    args: ["--port", "5176"],
  },
];

const urls = [
  "http://localhost:5175",
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5176",
  "http://localhost:5000/api-docs/",
];

console.log("========================================");
console.log("  DINE FAST Launcher Starting...");
console.log("========================================");

const children = [];

for (const app of apps) {
  if (!fs.existsSync(app.entry)) {
    console.log(`[SKIP] ${app.name}: missing ${app.entry}`);
    console.log(`       Run START_DINEFAST.bat once to install dependencies.`);
    continue;
  }
  try {
    const child = spawn(nodeBin, [app.entry, ...app.args], {
      cwd: app.cwd,
      stdio: "inherit",
      env: { ...process.env, NODE_OPTIONS: "" },
    });
    child.on("error", (err) => {
      console.error(`[ERROR] ${app.name} failed:`, err.message);
    });
    children.push(child);
    console.log(`[OK] Started ${app.name}`);
  } catch (err) {
    console.error(`[ERROR] Could not launch ${app.name}:`, err.message);
  }
}

setTimeout(() => {
  console.log("\n========================================");
  console.log("  Opening ALL 5 Apps in Browser:");
  for (const url of urls) {
    console.log(`   -> ${url}`);
    try {
      spawn("explorer.exe", [url], { stdio: "ignore", detached: true }).unref();
    } catch (err) {
      console.log(`   (Open manually: ${url})`);
    }
  }
  console.log("  Live Phone Link: https://dine-fast.vercel.app");
  console.log("  Press Ctrl+C to stop all servers.");
  console.log("========================================\n");
}, 5000);

process.on("SIGINT", () => {
  console.log("\nStopping DINE FAST servers...");
  for (const c of children) {
    try { c.kill(); } catch {}
  }
  process.exit(0);
});
