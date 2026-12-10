import path from "node:path";
import { run } from "./process.mjs";
import { git, pipelineIdentity } from "./git.mjs";
import { expectedNode, expectedPnpm, expectedRust } from "./environment.mjs";
import { verificationDirectory } from "./verification.mjs";

export function parseRefUpdates(input) {
  return input
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [localRef, localSha, remoteRef, remoteSha] = line.trim().split(/\s+/);
      if (
        !localRef ||
        !localSha ||
        !remoteRef ||
        !remoteSha ||
        !/^[0-9a-f]{40,64}$/.test(localSha) ||
        !/^[0-9a-f]{40,64}$/.test(remoteSha)
      )
        throw new Error(`Invalid pre-push ref update: ${line}`);
      return { localRef, localSha, remoteRef, remoteSha };
    });
}

export async function verifyPushedRefs(root, updates) {
  const { readdir, readFile } = await import("node:fs/promises");
  const directory = verificationDirectory();
  const files = await readdir(directory).catch(() => []);
  for (const update of updates) {
    if (/^0+$/.test(update.localSha)) {
      if (/^refs\/tags\/v\d/.test(update.remoteRef))
        throw new Error(`Release tag deletion rejected: ${update.remoteRef}`);
      continue;
    }
    const commit = await git(root, ["rev-parse", `${update.localSha}^{commit}`]);
    if (
      update.remoteRef.startsWith("refs/tags/") &&
      !/^0+$/.test(update.remoteSha) &&
      update.localSha !== update.remoteSha
    )
      throw new Error(`Tag replacement rejected: ${update.remoteRef}`);
    if (!/^0+$/.test(update.remoteSha)) {
      const base = await git(root, ["rev-parse", `${update.remoteSha}^{commit}`]).catch(() => "");
      if (!base)
        throw new Error(`Remote base ${update.remoteSha} unavailable; fetch before pushing.`);
      const fastForward = await run("git", ["merge-base", "--is-ancestor", base, commit], {
        cwd: root,
        inherit: false,
      });
      if (fastForward.code !== 0)
        throw new Error(`Non-fast-forward update rejected: ${update.remoteRef}`);
    }
    const identity = await pipelineIdentity(root, commit);
    const required = /^refs\/tags\/v\d/.test(update.remoteRef) ? "release-equivalent" : null;
    const candidates = files.filter(
      (file) => file.startsWith(`${commit}-`) && file.endsWith(".json"),
    );
    let valid = false;
    for (const file of candidates) {
      const record = JSON.parse(await readFile(path.join(directory, file), "utf8"));
      const tools = record.toolchain ?? [];
      if (
        record.successful &&
        record.sha === commit &&
        record.pipelineIdentity === identity &&
        tools[0] === expectedNode &&
        tools[1] === expectedPnpm &&
        tools[2]?.startsWith(expectedRust) &&
        tools[3]?.endsWith("0.20.2") &&
        tools[4]?.endsWith("0.9.3") &&
        (!required || record.profile === required) &&
        ["checks", "release-equivalent"].includes(record.profile)
      )
        valid = true;
    }
    if (!valid)
      throw new Error(
        `No current successful preflight record for pushed commit ${commit} (${required ?? "checks"} required).`,
      );
  }
}
