import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { commitCaskUpdate } from "./commit.mjs";

const source = readFileSync("scripts/homebrew/fixtures/yellowey.rb", "utf8");
const checksum = "b868dc54167b0a81b9cb2fb9773a72be176713d23f9c0de7b5f9f6a00456395b";
const roots = [];

function git(directory, args) {
  return execFileSync("git", args, {
    cwd: directory,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "yellowey-tap-git-test-"));
  roots.push(root);
  const repository = join(root, "tap");
  const remote = join(root, "remote.git");
  await mkdir(join(repository, "Casks"), { recursive: true });
  await writeFile(join(repository, "Casks/yellowey.rb"), source);
  git(root, ["init", "--bare", remote]);
  git(repository, ["init", "-b", "main"]);
  git(repository, ["config", "user.name", "Fixture"]);
  git(repository, ["config", "user.email", "fixture@example.test"]);
  git(repository, ["add", "Casks/yellowey.rb"]);
  git(repository, ["commit", "-m", "initial cask"]);
  git(repository, ["remote", "add", "origin", remote]);
  git(repository, ["push", "-u", "origin", "main"]);
  git(remote, ["symbolic-ref", "HEAD", "refs/heads/main"]);
  return { root, repository, remote };
}

afterEach(async () => {
  delete process.env.TAP_DIRECTORY;
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

describe("Homebrew cask commits", () => {
  it("pushes one update and makes repeated execution a no-op", async () => {
    const value = await fixture();
    await writeFile(
      join(value.repository, "Casks/yellowey.rb"),
      source.replace('version "0.1.8"', 'version "0.1.9"').replace(checksum, "b".repeat(64)),
    );
    process.env.TAP_DIRECTORY = value.repository;
    await commitCaskUpdate();
    const first = git(value.remote, ["rev-parse", "refs/heads/main"]).trim();
    expect(git(value.remote, ["show", "refs/heads/main:Casks/yellowey.rb"])).toContain(
      'version "0.1.9"',
    );
    await commitCaskUpdate();
    expect(git(value.remote, ["rev-parse", "refs/heads/main"]).trim()).toBe(first);
  });

  it("rejects concurrent non-fast-forward updates without overwriting remote work", async () => {
    const value = await fixture();
    await writeFile(
      join(value.repository, "Casks/yellowey.rb"),
      source.replace('version "0.1.8"', 'version "0.1.9"').replace(checksum, "b".repeat(64)),
    );
    const competitor = join(value.root, "competitor");
    git(value.root, ["clone", value.remote, competitor]);
    git(competitor, ["config", "user.name", "Fixture"]);
    git(competitor, ["config", "user.email", "fixture@example.test"]);
    await writeFile(join(competitor, "README.md"), "concurrent change\n");
    git(competitor, ["add", "README.md"]);
    git(competitor, ["commit", "-m", "concurrent change"]);
    git(competitor, ["push", "origin", "main"]);
    process.env.TAP_DIRECTORY = value.repository;
    await expect(commitCaskUpdate()).rejects.toThrow(/no force push/);
    expect(git(value.remote, ["show", "refs/heads/main:Casks/yellowey.rb"])).toContain(
      'version "0.1.8"',
    );
    expect(git(value.remote, ["show", "refs/heads/main:README.md"])).toContain("concurrent change");
  });
});
