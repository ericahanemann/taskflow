const { exec } = require("child_process");

const MAX_RETRIES = 30;
const INTERVAL_MS = 500;

function check(retries) {
  exec("docker compose ps redis", (err, stdout) => {
    if (err || !stdout.includes("healthy")) {
      if (retries <= 0) {
        console.error("Redis did not become healthy in time. Aborting.");
        process.exit(1);
      }
      process.stdout.write(".");
      setTimeout(() => check(retries - 1), INTERVAL_MS);
    } else {
      console.log("\nRedis is healthy.");
      process.exit(0);
    }
  });
}

console.log("Waiting for Redis to be healthy...");
check(MAX_RETRIES);
