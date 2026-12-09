import { isLicenseAllowed } from "./policy.mjs";
import { readLicenses } from "./report.mjs";

function checkLicenses(production) {
  const report = readLicenses(production);
  const scope = production ? "production" : "all";
  const violations = [];

  let count = 0;

  for (const [license, packages] of Object.entries(report)) {
    for (const pkg of packages) {
      count += pkg.versions.length;

      const disallowed = pkg.versions.filter(
        (version) => !isLicenseAllowed(pkg.name, license, production, version),
      );

      if (disallowed.length > 0) {
        violations.push(`${pkg.name} (${disallowed.join(", ")}): ${license}`);
      }
    }
  }

  if (violations.length > 0) {
    console.error(`\nLicense violations (${scope}):`);

    for (const violation of violations.sort()) {
      console.error(`  - ${violation}`);
    }

    return false;
  }

  console.log(`License check passed (${scope}): ${count} package versions.`);

  return true;
}

try {
  const productionPassed = checkLicenses(true);
  const allPassed = checkLicenses(false);

  if (!productionPassed || !allPassed) {
    process.exitCode = 1;
  }
} catch (error) {
  console.error("License check failed:", error.message);
  process.exitCode = 1;
}
