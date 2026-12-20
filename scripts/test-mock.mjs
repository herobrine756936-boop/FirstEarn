// Runs the original kit scripts without leaving a fixture server running.
import { spawn } from "node:child_process";
const server = spawn(process.execPath, ["scripts/mock.mjs"], { stdio: ["ignore", "pipe", "inherit"] });
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Mock startup timed out")), 15000);
    server.once("error", reject);
    server.once("exit", code => { clearTimeout(timer); reject(new Error(`Mock exited: ${code}`)); });
    server.stdout.on("data", chunk => {
      if (String(chunk).includes("Mock ready")) { clearTimeout(timer); resolve(); }
    });
  });
  const check = spawn(process.execPath, ["scripts/check.mjs"], { stdio: "inherit" });
  const code = await new Promise((resolve, reject) => { check.once("exit", resolve); check.once("error", reject); });
  if (code !== 0) process.exitCode = 1;
} finally { server.kill(); }
