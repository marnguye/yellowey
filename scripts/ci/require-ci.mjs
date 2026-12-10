import { requireRemoteCi } from "./release.mjs";

const sha = process.argv[2];
if (!/^[0-9a-f]{40,64}$/.test(sha ?? ""))
  throw new Error("Usage: node scripts/ci/require-ci.mjs <commit-sha>");
await requireRemoteCi(process.cwd(), sha);
