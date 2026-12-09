import { mkdtemp, mkdir, rename, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { inspectFrontendBundle } from "./bundle.mjs";
import { writeNodeNotices } from "./generate.mjs";
import { readLicenses } from "./report.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const outputDirectory = join(root, "src-tauri/resources/licenses");

async function main() {
  const report = readLicenses(false);
  const bundlePackages = new Set(await inspectFrontendBundle(root, report));
  const stagingDirectory = await mkdtemp(join(outputDirectory, ".node-stage-"));

  try {
    const stagedOutput = join(stagingDirectory, "node.txt");
    const count = await writeNodeNotices(stagedOutput, bundlePackages, report);
    await rename(stagedOutput, join(outputDirectory, "node.txt"));
    console.log(`Generated Node.js notices: ${count} bundled package versions.`);
  } finally {
    await rm(stagingDirectory, { recursive: true, force: true });
  }
}

try {
  await mkdir(outputDirectory, { recursive: true });
  await main();
} catch (error) {
  console.error("License generation failed:", error.message);
  process.exitCode = 1;
}
