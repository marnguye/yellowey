export function readVersionMetadata(files) {
  const packageVersion = JSON.parse(files["package.json"]).version;
  const tauriVersion = JSON.parse(files["src-tauri/tauri.conf.json"]).version;
  const cargoVersion = /^version\s*=\s*"([^"]+)"/m.exec(files["src-tauri/Cargo.toml"])?.[1];
  const cargoLockPackage = files["src-tauri/Cargo.lock"]
    .split(/(?=\[\[package\]\])/)
    .find((block) => /^name = "yellowey"$/m.test(block));
  const cargoLockVersion = /^version = "([^"]+)"/m.exec(cargoLockPackage ?? "")?.[1];
  if (
    [packageVersion, tauriVersion, cargoVersion, cargoLockVersion].some(
      (value) => value !== packageVersion,
    )
  ) {
    throw new Error("Application version metadata disagrees.");
  }
  return packageVersion;
}
