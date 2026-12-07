const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TYPES = new Set(["Added", "Improved", "Fixed", "Removed", "Security"]);

export function isStableVersion(value) {
  return VERSION.test(value);
}

export function isIsoDate(value) {
  const match = DATE.exec(value);
  if (!match) return false;
  const date = new Date(0);
  date.setUTCFullYear(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  date.setUTCHours(0, 0, 0, 0);
  return date.toISOString().slice(0, 10) === value;
}

export function parseChangelog(source) {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  if (lines.shift() !== "# Changelog") throw new Error("Changelog must start with '# Changelog'.");
  const sections = [];
  let section = null;
  for (const line of lines) {
    if (!line.trim()) continue;
    if (line.startsWith("## ")) {
      const heading = line.slice(3);
      if (heading === "Unreleased") {
        if (sections.some((item) => item.version === null))
          throw new Error("Duplicate Unreleased section.");
        section = { version: null, date: null, entries: [] };
      } else {
        const match = /^(\d+\.\d+\.\d+)(?: - (\d{4}-\d{2}-\d{2}))?$/.exec(heading);
        if (!match || !isStableVersion(match[1]) || (match[2] && !isIsoDate(match[2])))
          throw new Error(`Invalid release heading: ${line}`);
        if (sections.some((item) => item.version === match[1]))
          throw new Error(`Duplicate version: ${match[1]}`);
        section = { version: match[1], date: match[2] ?? null, entries: [] };
      }
      sections.push(section);
      continue;
    }
    if (!section) throw new Error(`Content outside a section: ${line}`);
    const entry = /^- \*\*(Added|Improved|Fixed|Removed|Security):\*\*\s+(.+)$/.exec(line);
    if (!entry || !TYPES.has(entry[1]) || !entry[2].trim())
      throw new Error(`Invalid changelog entry: ${line}`);
    section.entries.push({ type: entry[1], description: entry[2].trim() });
  }
  if (sections[0]?.version !== null) throw new Error("Unreleased section must be first.");
  const releases = sections.slice(1);
  for (let index = 1; index < releases.length; index += 1) {
    const previous = releases[index - 1].version.split(".").map(Number);
    const current = releases[index].version.split(".").map(Number);
    const difference = previous.findIndex((part, partIndex) => part !== current[partIndex]);
    if (difference >= 0 && previous[difference] < current[difference]) {
      throw new Error("Release versions must be in descending order.");
    }
  }
  return {
    unreleased: sections[0].entries,
    releases: releases.map(({ version, date, entries }) => ({ version, date, entries })),
  };
}

export function releaseNotes(changelog, version) {
  const release = changelog.releases.find((item) => item.version === version);
  if (!release) throw new Error(`Missing changelog section for ${version}.`);
  if (!release.entries.length) throw new Error(`Release ${version} has no entries.`);
  if (!release.date || !isIsoDate(release.date))
    throw new Error(`Release ${version} requires a valid date.`);
  return release.entries.map(({ type, description }) => `- **${type}:** ${description}`).join("\n");
}

export function serializeEntry({ type, description }) {
  return `- **${type}:** ${description}`;
}
