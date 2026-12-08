import type { ShortcutReferenceGroup } from "./shortcutReference";

function normalize(value: string): string {
  return value.normalize("NFKC").trim();
}

function tokenMatches(token: string, keys: string, text: string): boolean {
  const normalizedKeys = normalize(keys);
  const normalizedText = normalize(text).toLowerCase();

  if (/^[A-Za-z]{1,2}$/.test(token) || token.startsWith(":")) {
    return normalizedKeys.includes(token) || normalizedText.includes(token.toLowerCase());
  }

  const lowerToken = token.toLowerCase();

  return normalizedKeys.toLowerCase().includes(lowerToken) || normalizedText.includes(lowerToken);
}

export function searchShortcutGroups(
  groups: readonly ShortcutReferenceGroup[],
  query: string,
): ShortcutReferenceGroup[] {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);

  if (tokens.length === 0) {
    return [...groups];
  }

  return groups.flatMap((group) => {
    const rows = group.rows.filter((row) => {
      const searchableText = [group.name, group.context, row.description, ...row.modes].join(" ");

      return tokens.every((token) => tokenMatches(token, row.keys, searchableText));
    });

    return rows.length > 0 ? [{ ...group, rows }] : [];
  });
}
