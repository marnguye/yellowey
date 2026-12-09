# Homebrew release automation

Publishing a stable Yellowey GitHub release updates `marnguye/homebrew-tap/Casks/yellowey.rb`. Drafts and prereleases are ignored. Maintainers can recover by running the **Homebrew cask** workflow with the published `vMAJOR.MINOR.PATCH` tag.

Configure `HOMEBREW_TAP_TOKEN` as a Yellowey repository Actions secret. Use a fine-grained token scoped only to `marnguye/homebrew-tap`, with **Contents: read and write** permission. The workflow uses the repository `GITHUB_TOKEN` only to read Yellowey's public release and uses the dedicated token to check out and push the tap. Do not use the default `GITHUB_TOKEN` for cross-repository writes.

The updater verifies the published release and universal DMG, hashes the downloaded asset, rejects stale versions, and changes only the cask version and checksum. Workflow concurrency serializes updates; pushes are fast-forward only. No credentials are needed for local cask fixture tests.

The cask retains its existing `auto_updates true` setting alongside Yellowey's Tauri updater. Both update paths remain available under the current distribution policy.
