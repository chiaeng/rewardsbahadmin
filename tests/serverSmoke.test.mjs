import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const port = 4184;
const server = spawn(process.execPath, ["server.mjs"], {
  cwd: new URL("..", import.meta.url),
  env: { ...process.env, PORT: String(port) },
  stdio: ["ignore", "pipe", "pipe"]
});

let stdout = "";
let stderr = "";
server.stdout.on("data", (chunk) => {
  stdout += chunk.toString();
});
server.stderr.on("data", (chunk) => {
  stderr += chunk.toString();
});

try {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`Server did not start. ${stderr}`)), 5000);
    server.stdout.on("data", () => {
      if (stdout.includes(`http://127.0.0.1:${port}`)) {
        clearTimeout(timeout);
        resolve();
      }
    });
  });

  const response = await fetch(`http://127.0.0.1:${port}`);
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /RewardsBah Admin/);

  const coreResponse = await fetch(`http://127.0.0.1:${port}/app-core.mjs`);
  assert.equal(coreResponse.status, 200);

  console.log("Server smoke test passed.");
} finally {
  server.kill();
}
