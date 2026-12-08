export function readVersionMetadata(files) {
  const packageVersion = JSON.parse(files["package.json"]).version;
  const tauriVersion = JSON.parse(files["src-tauri/tauri.conf.json"]).version;
  const cargoVersion = /^version\s*=\s*"([^"]+)"/m.exec(files["src-tauri/Cargo.toml"])?.[1];
  const cargoLockPackage = files["src-tauri/Cargo.lock"]
    .split(/(?=\[\[package\]\])/)
    .find((block) => /^name = "yellowey"$/m.test(block));
  const cargoLockVersion = /^version = "([^"]+)"/m.exec(cargoLockPackage ?? "")?.[1];
  const iosProject = /^\s*CFBundleShortVersionString:\s*(\S+)/m.exec(
    files["src-tauri/gen/apple/project.yml"],
  )?.[1];
  const iosProjectBuild = /^\s*CFBundleVersion:\s*"?([^"\s]+)"?/m.exec(
    files["src-tauri/gen/apple/project.yml"],
  )?.[1];
  const iosPlist = /<key>CFBundleShortVersionString<\/key>\s*<string>([^<]+)<\/string>/.exec(
    files["src-tauri/gen/apple/yellowey_iOS/Info.plist"],
  )?.[1];
  const iosPlistBuild = /<key>CFBundleVersion<\/key>\s*<string>([^<]+)<\/string>/.exec(
    files["src-tauri/gen/apple/yellowey_iOS/Info.plist"],
  )?.[1];
  if (
    [
      packageVersion,
      tauriVersion,
      cargoVersion,
      cargoLockVersion,
      iosProject,
      iosProjectBuild,
      iosPlist,
      iosPlistBuild,
    ].some((value) => value !== packageVersion)
  ) {
    throw new Error("Application version metadata disagrees.");
  }
  return packageVersion;
}
