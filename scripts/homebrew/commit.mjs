import { execFileSync } from "node:child_process";
import { readFile, realpath } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readCaskVersionAndChecksum } from "./cask.mjs";

function git(directory, args, allowFailure = false) {
  try {
    return execFileSync("git", args, {
      cwd: directory,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (allowFailure) return null;
    throw error;
  }
}

async function main() {
  const tapDirectory = process.env.TAP_DIRECTORY;
  if (!tapDirectory) throw new Error("Missing Homebrew tap checkout.");
  const root = await realpath(tapDirectory);
  const worktree = await realpath(git(root, ["rev-parse", "--show-toplevel"]).trim());
  if (worktree !== root) throw new Error("Homebrew tap path is not a Git worktree root.");

  const changes = git(root, ["status", "--porcelain", "--untracked-files=all"])
    .split("\n")
    .filter(Boolean);
  if (changes.length === 0) {
    console.log("Homebrew tap already up to date; no commit needed.");
    return;
  }
  if (changes.length !== 1 || changes[0].slice(3) !== "Casks/yellowey.rb") {
    throw new Error("Homebrew checkout contains unexpected changes; refusing to commit.");
  }

  const cask = readCaskVersionAndChecksum(
    await readFile(resolve(root, "Casks/yellowey.rb"), "utf8"),
  );
  git(root, ["config", "user.name", "github-actions[bot]"]);
  git(root, ["config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"]);
  git(root, ["add", "--", "Casks/yellowey.rb"]);

  if (git(root, ["diff", "--cached", "--quiet", "--", "Casks/yellowey.rb"], true) !== null) {
    throw new Error("Cask update was not staged.");
  }

  git(root, ["commit", "-m", `Update Yellowey cask to ${cask.version}`]);
  try {
    git(root, ["push", "origin", "HEAD:main"]);
  } catch {
    throw new Error(
      "Homebrew tap push failed, likely due to concurrent changes; no force push was attempted.",
    );
  }
  console.log(`Updated Homebrew tap cask to ${cask.version}.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await main();
  } catch (error) {
    console.error(`Homebrew tap commit failed: ${error.message}`);
    process.exitCode = 1;
  }
}

export { main as commitCaskUpdate };
