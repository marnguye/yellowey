import { spawn } from "node:child_process";

export function run(command, args, { cwd, env = process.env, inherit = true } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env,
      stdio: inherit ? "inherit" : ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    const onInterrupt = () => child.kill("SIGINT");
    const onTerminate = () => child.kill("SIGTERM");
    process.once("SIGINT", onInterrupt);
    process.once("SIGTERM", onTerminate);

    if (!inherit) {
      child.stdout.setEncoding("utf8").on("data", (value) => (stdout += value));
      child.stderr.setEncoding("utf8").on("data", (value) => (stderr += value));
    }
    child.once("error", reject);
    child.once("close", (code, signal) => {
      process.removeListener("SIGINT", onInterrupt);
      process.removeListener("SIGTERM", onTerminate);
      resolve({ code: code ?? 1, signal, stdout, stderr });
    });
  });
}
