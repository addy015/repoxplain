import { spawn } from "node:child_process";

const targets = [
  { name: "server", dir: "server" },
  { name: "client", dir: "client" },
];

const children = [];
let shuttingDown = false;

function killChild(child) {
  if (!child?.pid || child.killed) return;
  if (process.platform === "win32") {
    spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    child.kill("SIGTERM");
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    killChild(child);
  }
  setTimeout(() => process.exit(exitCode), 200);
}

for (const { name, dir } of targets) {
  const child = spawn(`npm --prefix ${dir} run dev`, {
    stdio: "inherit",
    shell: true,
  });

  child.on("exit", (code) => {
    if (!shuttingDown && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
      shutdown(code ?? 1);
    }
  });

  children.push(child);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
