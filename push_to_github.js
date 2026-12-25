// =============================================================================
// BiteRoute — PUSH TO GITHUB (One-Click)
// Open this file in VS Code and click the Run icon (▶) at the top-right.
// Safe: never force-pushes, and .gitignore already blocks .env / secrets.
// =============================================================================

const { execSync } = require("child_process");

const REPO_URL = "https://github.com/Namangarg-06/FOODIE.git";

const cleanEnv = { ...process.env };
delete cleanEnv.NODE_OPTIONS;
delete cleanEnv.VSCODE_INSPECTOR_OPTIONS;
// Keep temp files on D: drive instead of C:
cleanEnv.TEMP = "D:\\BiteRouteCache\\tmp";
cleanEnv.TMP = "D:\\BiteRouteCache\\tmp";
const fs = require("fs");
fs.mkdirSync("D:\\BiteRouteCache\\tmp", { recursive: true });

function run(cmd, ignoreError = false) {
  console.log("\n> " + cmd);
  try {
    execSync(cmd, { cwd: __dirname, env: cleanEnv, stdio: "inherit" });
  } catch (err) {
    if (!ignoreError) {
      console.error("\n[STOPPED] Command failed:", cmd);
      process.exit(1);
    }
  }
}

run("git init");
run("git branch -M main");
run("git add .");
run('git commit -m "Initial BiteRoute platform (Steps 1-20)"', true);
run("git remote remove origin", true);
run(`git remote add origin ${REPO_URL}`);
run("git push -u origin main");

console.log("\nDONE! Code pushed to " + REPO_URL);
