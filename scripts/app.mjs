import { spawn } from "node:child_process";
const env = { ...process.env, FIRSTEARN_APP: "1", NEXT_PUBLIC_GIGS_MOCK: "0" };
const start = (...args) =>
  spawn(process.execPath, args, { env, stdio: "inherit" });
const next = "node_modules/next/dist/bin/next";
if (process.argv.includes("--build"))
  start(next, "build").on("exit", (code) => process.exit(code ?? 1));
else {
  const api = start("scripts/server.mjs");
  const web = start(
    next,
    process.argv.includes("--dev")?"dev":"start",
    "--hostname",
    process.env.FIRSTEARN_HOST || "127.0.0.1",
    "--port",
    process.env.PORT || "3200",
  );
  const stop = () => {
    api.kill();
    web.kill();
  };
  for (const child of [api, web])
    child.once("exit", (code) => {
      process.exitCode = code ?? 1;
      stop();
    });
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}
