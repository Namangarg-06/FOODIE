// =============================================================================
// BiteRoute — RUN ALL
// Open this file in VS Code and click the Run icon (▶) at the top-right.
// Note: On Windows, if Node.js throws "spawn EPERM" (caused by full C: drive,
// Windows Security / Smart App Control, or Node v24 bug), run `run.bat` directly!
// =============================================================================

const { spawn } = require("child_process");
const path = require("path");

const rootDir = __dirname;
const batPath = path.join(rootDir, "run_all_browser.bat");

const cleanEnv = { ...process.env };
delete cleanEnv.NODE_OPTIONS;
delete cleanEnv.VSCODE_INSPECTOR_OPTIONS;
cleanEnv.TEMP = "D:\\BiteRouteCache\\tmp";
cleanEnv.TMP = "D:\\BiteRouteCache\\tmp";

console.log("Starting BiteRoute (Website + Admin + API) & opening browser...");

let child;
try {
  child = spawn("cmd.exe", ["/c", batPath], {
    cwd: rootDir,
    env: cleanEnv,
    stdio: "inherit",
    windowsHide: false,
  });
} catch (err) {
  handleSpawnError(err);
  process.exit(1);
}

child.on("error", (err) => {
  handleSpawnError(err);
  process.exit(1);
});

child.on("exit", (code) => {
  if (code !== 0) {
    console.error("BiteRoute launcher exited with code:", code);
  }
});

function handleSpawnError(err) {
  console.error("\n[ERROR] Node.js could not spawn cmd.exe:", err.code || err.message);
  if (err.code === "EPERM") {
    console.error("\nWHY THIS HAPPENS ON WINDOWS:");
    console.error("  Your PC blocked node.exe from spawning child processes (spawn EPERM).");
    console.error("  Common causes: Node.js v24 + Windows Security / low C: drive disk space.");
    console.error("\nFASTEST FIX (NO Node spawn needed):");
    console.error("  1. Run directly in this terminal:  run_all_browser.bat");
    console.error("  2. Free at least 5-10 GB on C: drive.");
    console.error("  3. If pnpm also gives spawn EPERM, install Node.js 22 LTS from https://nodejs.org");
    console.error("     and check Windows Security > Virus & threat protection > Protection history.");
  }
}
