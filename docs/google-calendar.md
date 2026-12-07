# Google Calendar configuration

Google account connection is optional. Local calendars work without Google credentials. Google OAuth credentials are native build configuration and never enter Vite environment variables, SQLite, preferences, or webview state.

## Configure Google Cloud

1. Create a Google Cloud project owned by Yellowey's maintainer.
2. Enable Google Calendar API.
3. Configure Google Auth Platform branding, audience, support contact, and privacy policy.
4. Choose External audience for public users. Add developer test accounts while the app remains in Testing.
5. Add only `openid`, `email`, `https://www.googleapis.com/auth/calendar.events`, and `https://www.googleapis.com/auth/calendar.calendarlist.readonly`.
6. Create an OAuth client with application type **Desktop app**.
7. Keep its client ID separate from user credentials. Desktop clients are public clients. The optional client secret can be distributed and is not a security boundary.

Google requires OAuth verification for public apps using sensitive scopes. Do not describe Yellowey as verified or approved until Google completes required reviews. API quota and account limits remain controlled by the Google Cloud project.

## Development build

Set native compile-time variables before launching Tauri:

```bash
YELLOWEY_GOOGLE_OAUTH_CLIENT_ID="<desktop-client-id>" pnpm tauri dev
```

`YELLOWEY_GOOGLE_OAUTH_CLIENT_SECRET` is optional and may be set for token endpoints that require desktop client metadata. Do not put either value in `.env`, `VITE_*`, frontend code, or source control. Rebuild the native app after changing configuration. Builds without a client ID show Google connection as unavailable.

## Production distribution

Set GitHub Actions variable `YELLOWEY_GOOGLE_OAUTH_CLIENT_ID` for production builds. If Google requires a client secret, store it as `YELLOWEY_GOOGLE_OAUTH_CLIENT_SECRET` secret; its secrecy does not protect a public desktop client. The release workflow must fail when the client ID is missing.

Public users use Yellowey's configured client and must not create their own Google Cloud projects. While the consent screen is in Testing, Google documents that test-user authorizations expire after seven days, including refresh tokens. Move to the appropriate production audience and complete verification before public release.

## Native synchronization

The native flow uses Authorization Code with PKCE S256, random state, system browser, a short-lived loopback listener bound to `127.0.0.1`, the requested scopes above, and OpenID Connect UserInfo for stable subject and email. Refresh tokens are stored in macOS Keychain. Access tokens are refreshed and cached in native memory; token refreshes are serialized per account.

Google Calendar API v3 calls originate in Rust. Initial and incremental event pages are persisted into SQLite with account/calendar-scoped provider IDs and ETags. The cursor is committed after the final page. HTTP 410 starts a replacement full scan and only retires stale cached events after that scan completes. Event create/update/delete changes commit locally with an outbox record before network delivery. Creates use a stable Google event ID and reconcile by fetching it before retrying an ambiguous insert. One native scheduler runs immediately at startup and after account connection, schedules local outbound mutations and manual requests, checks stale data on focus, and polls every 60 seconds in the foreground or every 300 seconds in the background.

When inbound changes conflict with pending local changes, Yellowey stores typed local and remote snapshots plus their base/current ETags. Accounts offers a conflict list and inspector with explicit “Keep my version”, “Use Google version”, and, for two active events only, “Keep both” choices. Resolution re-fetches the remote event and checks its revision before committing. Local/duplicate copies that need provider writes remain marked pending until the outbox confirms delivery; transient or permanent failures retain the conflict and operation for review or retry. Deleted versions are shown explicitly. Provider payloads and internal IDs are not shown in the UI.

Recurring definitions and provider event metadata are retained, but recurrence occurrences are not yet expanded into the calendar and recurrence editing or series splitting is unavailable. Conflict records are durable but have no inspection/resolution panel, and the frontend currently reads the full cached event list rather than issuing per-view range queries. Do not treat these features as complete. SQLite is not encrypted by Yellowey; Keychain protects OAuth refresh credentials only.

Disconnect removes cached account calendar metadata and Keychain credentials after checking for pending outbox/conflict records. It attempts Google token revocation. If the device is offline, local disconnection still succeeds and the UI reports that remote revocation was not confirmed. Disconnect does not delete Google calendars or events and does not revoke authorization on other devices or sessions.

## References

- [OAuth 2.0 for Desktop Apps](https://developers.google.com/identity/protocols/oauth2/native-app)
- [Google Calendar API scopes](https://developers.google.com/workspace/calendar/api/auth)
- [Configure OAuth consent and choose scopes](https://developers.google.com/workspace/guides/configure-oauth-consent)
- [Google Calendar incremental synchronization](https://developers.google.com/workspace/calendar/api/guides/sync)
- [Google Calendar event insertion and client IDs](https://developers.google.com/workspace/calendar/api/v3/reference/events/insert)
- [Google Calendar recurring event instances](https://developers.google.com/workspace/calendar/api/v3/reference/events/instances)
- [Manage OAuth app audience and test users](https://support.google.com/cloud/answer/15549945)
