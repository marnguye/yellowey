export function assertReleaseMetadata(input: {
  release: { draft: boolean; tag_name: string; body: string | null };
  metadata: { version: string; notes: string | null };
  tag: string;
  version: string;
  notes: string;
}): void;
