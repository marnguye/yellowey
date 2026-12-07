export const MAX_RELEASE_NOTES_LENGTH = 6000;
export const MAX_RELEASE_NOTES_LINES = 40;

export function getSafeReleaseNotes(notes: string | null): string | null {
  if (!notes || notes.length > MAX_RELEASE_NOTES_LENGTH) return null;
  const lines = notes.replace(/\r\n?/g, "\n").split("\n").slice(0, MAX_RELEASE_NOTES_LINES);
  const safe = [...lines.join("\n")]
    .filter((character) => {
      const code = character.charCodeAt(0);
      return code === 9 || code === 10 || (code >= 32 && (code < 127 || code > 159));
    })
    .join("")
    .trim();
  return safe || null;
}
