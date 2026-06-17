const { spawn } = require("node:child_process");

const port = process.env.PORT || "8084";
const cli = spawn(process.execPath, ["node_modules/expo/bin/cli", "start", "--lan", "--port", port, "--clear"], {
  cwd: process.cwd(),
  stdio: ["ignore", "pipe", "pipe"]
});

let output = "";
cli.stdout.on("data", (chunk) => {
  output += chunk.toString();
});
cli.stderr.on("data", (chunk) => {
  output += chunk.toString();
});

async function waitForServer() {
  const started = Date.now();
  while (Date.now() - started < 30000) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/status`);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Expo server did not start.");
}

(async () => {
  try {
    await waitForServer();
    const manifestResponse = await fetch(`http://127.0.0.1:${port}`, {
      headers: {
        accept: "application/expo+json,application/json",
        "expo-platform": "android"
      }
    });
    const manifestText = await manifestResponse.text();
    console.log(`Manifest status: ${manifestResponse.status}`);
    console.log(manifestText.slice(0, 500));
    const manifest = JSON.parse(manifestText);
    const bundleResponse = await fetch(manifest.launchAsset.url);
    const bundleText = await bundleResponse.text();
    console.log(`Bundle status: ${bundleResponse.status}`);
    console.log(bundleText.slice(0, 500));
  } catch (error) {
    console.error(error.stack || error.message);
    console.error(output);
    process.exitCode = 1;
  } finally {
    cli.kill();
  }
})();
