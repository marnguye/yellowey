use std::collections::HashMap;
use std::sync::{Arc, Mutex};

use rusqlite::OptionalExtension;
use serde::Serialize;

use crate::accounts::token::{GoogleTokenManager, TokenFailure};
use crate::database::{Database, Error, Result};
use crate::events::model::EventInput;
use crate::providers::google::{GoogleApi, GoogleApiError, GoogleEvent, GoogleEventDateTime};

use super::conflicts::{self, ConflictDetails, ConflictRecord, ConflictResolution};
use super::repository::{self, EventChanges, RemoteEvent, SyncTarget};

const MAX_PAGES: usize = 1000;

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncStatus {
    pub account_id: String,
    pub calendar_id: String,
    pub last_success_at: Option<String>,
    pub last_attempt_at: Option<String>,
    pub error: Option<String>,
    pub pending_count: u32,
    pub conflict_count: u32,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum SyncOutcome {
    Successful,
    PartiallySuccessful,
    Failed,
    Deferred,
    Coalesced,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncReport {
    pub outcome: SyncOutcome,
    pub accounts_processed: usize,
    pub statuses: Vec<SyncStatus>,
    pub changed: bool,
    pub sqlite_committed: bool,
    pub inserted: usize,
    pub updated: usize,
    pub deleted: usize,
    pub full_syncs: usize,
    pub incremental_syncs: usize,
    pub successful_calendars: usize,
    pub deferred_calendars: usize,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConflictResolutionResult {
    pub queued: bool,
    pub changed: bool,
}

pub struct SyncEngine {
    database: Arc<Database>,
    tokens: Option<Arc<GoogleTokenManager>>,
    api: GoogleApi,
    account_locks: Mutex<HashMap<String, Arc<Mutex<()>>>>,
}

pub(crate) fn empty_report(outcome: SyncOutcome) -> SyncReport {
    SyncReport {
        outcome,
        accounts_processed: 0,
        statuses: Vec::new(),
        changed: false,
        sqlite_committed: false,
        inserted: 0,
        updated: 0,
        deleted: 0,
        full_syncs: 0,
        incremental_syncs: 0,
        successful_calendars: 0,
        deferred_calendars: 0,
    }
}

impl SyncEngine {
    pub fn new(database: Arc<Database>) -> Self {
        Self {
            database,
            tokens: GoogleTokenManager::from_keychain().ok().map(Arc::new),
            api: GoogleApi::new().expect("fixed Google API URL is valid"),
            account_locks: Mutex::new(HashMap::new()),
        }
    }

    #[cfg(test)]
    fn with_api(database: Arc<Database>, api: GoogleApi) -> Self {
        Self {
            database,
            tokens: None,
            api,
            account_locks: Mutex::new(HashMap::new()),
        }
    }

    #[cfg(test)]
    fn with_api_and_tokens(
        database: Arc<Database>,
        api: GoogleApi,
        tokens: Arc<GoogleTokenManager>,
    ) -> Self {
        Self {
            database,
            tokens: Some(tokens),
            api,
            account_locks: Mutex::new(HashMap::new()),
        }
    }

    pub fn sync_account(&self, account_id: &str) -> Result<SyncReport> {
        self.sync_account_inner(account_id, None)
    }

    pub fn sync_account_with_token(
        &self,
        account_id: &str,
        access_token: &str,
    ) -> Result<SyncReport> {
        self.sync_account_inner(account_id, Some(access_token))
    }

    pub fn list_conflicts(&self, account_id: Option<&str>) -> Result<Vec<ConflictDetails>> {
        self.database
            .with(|connection| conflicts::list(connection, account_id))
    }

    pub fn conflict(&self, conflict_id: &str) -> Result<ConflictDetails> {
        self.database
            .with(|connection| conflicts::get(connection, conflict_id))
    }

    pub fn resolve_conflict(
        &self,
        conflict_id: &str,
        revision: &str,
        resolution: ConflictResolution,
    ) -> Result<ConflictResolutionResult> {
        let record = self
            .database
            .with(|connection| conflicts::load_for_resolution(connection, conflict_id, revision))?;
        if !matches!(record.access_level.as_str(), "owner" | "writer")
            && !matches!(resolution, ConflictResolution::UseGoogle)
        {
            return Err(Error::Invalid("This Google calendar is read-only."));
        }
        let account_lock = {
            let mut locks = self
                .account_locks
                .lock()
                .unwrap_or_else(|error| error.into_inner());
            Arc::clone(locks.entry(record.account_id.clone()).or_default())
        };
        let _guard = account_lock
            .lock()
            .unwrap_or_else(|error| error.into_inner());
        let subject = self
            .database
            .with(|connection| repository::account_subject(connection, &record.account_id))?;
        let tokens = self.tokens.as_ref().ok_or(Error::Invalid(
            "Google Calendar is not configured in this build.",
        ))?;
        let mut token = tokens
            .access_token(&subject)
            .map_err(|failure| match failure {
                TokenFailure::ReconnectRequired => {
                    Error::Invalid("Reconnect this Google account to continue.")
                }
                TokenFailure::TemporarilyUnavailable => {
                    Error::Invalid("Google token refresh is temporarily unavailable.")
                }
            })?;
        let provider_id = record
            .provider_event_id
            .clone()
            .unwrap_or(stable_google_event_id(&record.event_id)?);
        let current = match self.request_with_refresh(&subject, &mut token, |access| {
            self.api
                .get_event(access, &record.provider_calendar_id, &provider_id)
        }) {
            Ok(event) => Some(
                map_event(event, false)
                    .map_err(|_| Error::Invalid("Google returned an invalid event."))?,
            ),
            Err(error) if error.status == Some(404) => None,
            Err(error) => return Err(api_error(error)),
        };
        if !remote_matches(&record, current.as_ref())? {
            self.database
                .with(|connection| conflicts::refresh(connection, &record, current.as_ref()))?;
            return Err(Error::Conflict);
        }
        let changed = self.database.with(|connection| {
            conflicts::apply(connection, &record, revision, resolution, current.as_ref())
        })?;
        Ok(ConflictResolutionResult {
            queued: matches!(
                resolution,
                ConflictResolution::KeepLocal
                    | ConflictResolution::KeepBoth
                    | ConflictResolution::Retry
            ),
            changed,
        })
    }

    pub fn invalidate_credentials(&self, subject: &str) {
        if let Some(tokens) = &self.tokens {
            tokens.invalidate(subject);
        }
    }

    pub fn sync_calendar_id(&self, calendar_id: &str) -> Result<SyncReport> {
        let account_id: Option<String> = self.database.with(|connection| {
            connection
                .query_row(
                    "SELECT account_id FROM calendars WHERE id = ?1 AND source = 'google'",
                    [calendar_id],
                    |row| row.get(0),
                )
                .optional()
                .map_err(Into::into)
        })?;
        match account_id {
            Some(account_id) => self.sync_account(&account_id),
            None => Ok(empty_report(SyncOutcome::Successful)),
        }
    }

    pub fn sync_all_connected(&self) -> Result<SyncReport> {
        let account_ids = self
            .database
            .with(|connection| repository::connected_account_ids(connection))?;
        let accounts_processed = account_ids.len();
        let mut statuses = Vec::new();
        let mut changed = false;
        let mut sqlite_committed = false;
        let mut failures = 0;
        let mut totals = EventChanges::default();
        let mut full_syncs = 0;
        let mut incremental_syncs = 0;
        let mut successful_calendars = 0;
        let mut deferred_calendars = 0;
        for account_id in account_ids {
            match self.sync_account(&account_id) {
                Ok(report) => {
                    changed |= report.changed;
                    sqlite_committed |= report.sqlite_committed;
                    totals.add(EventChanges {
                        inserted: report.inserted,
                        updated: report.updated,
                        deleted: report.deleted,
                    });
                    full_syncs += report.full_syncs;
                    incremental_syncs += report.incremental_syncs;
                    successful_calendars += report.successful_calendars;
                    deferred_calendars += report.deferred_calendars;
                    failures += usize::from(matches!(
                        report.outcome,
                        SyncOutcome::Failed | SyncOutcome::PartiallySuccessful
                    ));
                    statuses.extend(report.statuses);
                }
                Err(_) => {
                    failures += 1;
                    sqlite_committed = true;
                }
            }
        }
        let outcome = if failures == 0 && deferred_calendars == 0 {
            SyncOutcome::Successful
        } else if successful_calendars > 0 {
            SyncOutcome::PartiallySuccessful
        } else if deferred_calendars > 0 {
            SyncOutcome::Deferred
        } else {
            SyncOutcome::Failed
        };
        Ok(SyncReport {
            outcome,
            accounts_processed,
            statuses,
            changed,
            sqlite_committed,
            inserted: totals.inserted,
            updated: totals.updated,
            deleted: totals.deleted,
            full_syncs,
            incremental_syncs,
            successful_calendars,
            deferred_calendars,
        })
    }

    fn sync_account_inner(
        &self,
        account_id: &str,
        supplied_token: Option<&str>,
    ) -> Result<SyncReport> {
        if account_id.is_empty() || account_id.len() > 64 {
            return Err(Error::Invalid("Invalid account identifier."));
        }
        let account_lock = {
            let mut locks = self
                .account_locks
                .lock()
                .unwrap_or_else(|error| error.into_inner());
            Arc::clone(locks.entry(account_id.to_owned()).or_default())
        };
        let _guard = account_lock
            .lock()
            .unwrap_or_else(|error| error.into_inner());
        let (subject, targets) = self.database.with(|connection| {
            let subject = repository::account_subject(connection, account_id)?;
            let targets = repository::targets(connection, account_id)?;
            Ok((subject, targets))
        })?;
        self.database.with(|connection| {
            for target in &targets {
                repository::record_attempt(connection, target)?;
            }
            Ok(())
        })?;
        let sqlite_committed = !targets.is_empty();
        let mut token = if let Some(token) = supplied_token {
            token.to_owned()
        } else {
            let tokens = self.tokens.as_ref().ok_or(Error::Invalid(
                "Google Calendar is not configured in this build.",
            ))?;
            match tokens.access_token(&subject) {
                Ok(token) => token,
                Err(TokenFailure::ReconnectRequired) => {
                    self.database.with(|connection| {
                        repository::mark_reconnect_required(connection, account_id)
                    })?;
                    return Err(Error::Invalid(
                        "Reconnect this Google account to continue syncing.",
                    ));
                }
                Err(TokenFailure::TemporarilyUnavailable) => {
                    let error = Error::Invalid("Google token refresh is temporarily unavailable.");
                    for target in &targets {
                        record_target_error(&self.database, target, &error);
                    }
                    return Ok(SyncReport {
                        outcome: SyncOutcome::Failed,
                        accounts_processed: 1,
                        statuses: targets
                            .iter()
                            .map(|target| self.status(target))
                            .collect::<Result<Vec<_>>>()?,
                        changed: false,
                        sqlite_committed,
                        inserted: 0,
                        updated: 0,
                        deleted: 0,
                        full_syncs: 0,
                        incremental_syncs: 0,
                        successful_calendars: 0,
                        deferred_calendars: 0,
                    });
                }
            }
        };

        let mut statuses = Vec::with_capacity(targets.len());
        let mut changed = false;
        let mut totals = EventChanges::default();
        let mut full_syncs = 0;
        let mut incremental_syncs = 0;
        let mut failures = 0;
        let mut successes = 0;
        let mut deferred = 0;
        let mut account_blocked = false;
        for target in targets {
            if repository::retry_deferred(&target) {
                deferred += 1;
                statuses.push(self.status(&target)?);
                continue;
            }
            if target.sync_token.is_some() {
                incremental_syncs += 1;
            } else {
                full_syncs += 1;
            }
            let mut outbox_changes = EventChanges::default();
            let outbox_result = self.process_outbox(&mut token, &target, &mut outbox_changes);
            changed |=
                outbox_changes.inserted + outbox_changes.updated + outbox_changes.deleted > 0;
            totals.add(outbox_changes);
            if let Err(error) = &outbox_result {
                failures += 1;
                record_target_error(&self.database, &target, error);
                account_blocked = is_account_wide(error);
            }
            if account_blocked {
                statuses.push(self.status(&target)?);
                break;
            }
            let mut calendar_changes = EventChanges::default();
            let result = self.sync_calendar(&mut token, &target, &mut calendar_changes);
            changed |=
                calendar_changes.inserted + calendar_changes.updated + calendar_changes.deleted > 0;
            totals.add(calendar_changes);
            match result {
                Ok(()) => {
                    successes += 1;
                    let _ = self.database.with(|connection| {
                        crate::accounts::repository::update_status(
                            connection,
                            account_id,
                            "connected",
                        )
                    });
                }
                Err(error) => {
                    failures += 1;
                    record_target_error(&self.database, &target, &error);
                    account_blocked = is_account_wide(&error);
                }
            }
            statuses.push(self.status(&target)?);
            if account_blocked {
                break;
            }
        }
        let outcome = if failures == 0 && deferred == 0 {
            SyncOutcome::Successful
        } else if successes > 0 {
            SyncOutcome::PartiallySuccessful
        } else if deferred > 0 {
            SyncOutcome::Deferred
        } else {
            SyncOutcome::Failed
        };
        Ok(SyncReport {
            outcome,
            accounts_processed: 1,
            statuses,
            changed,
            sqlite_committed,
            inserted: totals.inserted,
            updated: totals.updated,
            deleted: totals.deleted,
            full_syncs,
            incremental_syncs,
            successful_calendars: successes,
            deferred_calendars: deferred,
        })
    }

    fn process_outbox(
        &self,
        access_token: &mut String,
        target: &SyncTarget,
        changes: &mut EventChanges,
    ) -> Result<()> {
        if !matches!(target.access_level.as_str(), "owner" | "writer") {
            return Ok(());
        }
        let subject = self
            .database
            .with(|connection| repository::account_subject(connection, &target.account_id))?;
        let items = self
            .database
            .with(|connection| repository::pending_outbox(connection, target))?;
        for item in items {
            if !self
                .database
                .with(|connection| repository::claim_outbox(connection, &item))?
            {
                continue;
            }
            let mutation: serde_json::Value = match serde_json::from_str(&item.mutation) {
                Ok(mutation) => mutation,
                Err(_) => {
                    self.database.with(|connection| {
                        repository::fail_outbox(connection, &item, "failed", None)
                    })?;
                    continue;
                }
            };
            let result = match item.operation.as_str() {
                "create" => {
                    let provider_id = match stable_google_event_id(&item.event_id) {
                        Ok(id) => id,
                        Err(_) => {
                            self.database.with(|connection| {
                                repository::fail_outbox(connection, &item, "failed", None)
                            })?;
                            continue;
                        }
                    };
                    self.request_with_refresh(&subject, access_token, |token| {
                        match self
                            .api
                            .get_event(token, &item.provider_calendar_id, &provider_id)
                        {
                            Ok(existing) => Ok(existing),
                            Err(error) if error.status == Some(404) => self.api.insert_event(
                                token,
                                &item.provider_calendar_id,
                                &provider_id,
                                &mutation,
                            ),
                            Err(error) => Err(error),
                        }
                    })
                }
                "update" => {
                    let Some(provider_id) = item.provider_event_id.as_deref() else {
                        self.database.with(|connection| {
                            repository::fail_outbox(connection, &item, "failed", None)
                        })?;
                        continue;
                    };
                    self.request_with_refresh(&subject, access_token, |token| {
                        self.api.patch_event(
                            token,
                            &item.provider_calendar_id,
                            provider_id,
                            item.base_etag.as_deref(),
                            &mutation,
                        )
                    })
                }
                "delete" => {
                    let Some(provider_id) = item.provider_event_id.as_deref().or_else(|| {
                        mutation
                            .get("providerEventId")
                            .and_then(serde_json::Value::as_str)
                    }) else {
                        self.database.with(|connection| {
                            repository::fail_outbox(connection, &item, "failed", None)
                        })?;
                        continue;
                    };
                    match self.request_with_refresh(&subject, access_token, |token| {
                        self.api.delete_event(
                            token,
                            &item.provider_calendar_id,
                            provider_id,
                            item.base_etag.as_deref(),
                        )
                    }) {
                        Ok(()) => {
                            self.database.with(|connection| {
                                repository::complete_outbox(connection, &item, None)
                            })?;
                            changes.deleted += 1;
                            continue;
                        }
                        Err(error) => Err(error),
                    }
                }
                _ => {
                    self.database.with(|connection| {
                        repository::fail_outbox(connection, &item, "failed", None)
                    })?;
                    continue;
                }
            };
            match result {
                Ok(remote) => {
                    let mapped = match map_event(remote, false) {
                        Ok(mapped) => mapped,
                        Err(_) => {
                            self.database.with(|connection| {
                                repository::fail_outbox(connection, &item, "retry", None)
                            })?;
                            return Err(Error::Invalid("Google returned an invalid event."));
                        }
                    };
                    self.database.with(|connection| {
                        repository::complete_outbox(connection, &item, Some(&mapped))
                    })?;
                    if item.operation == "create" {
                        changes.inserted += 1;
                    } else {
                        changes.updated += 1;
                    }
                }
                Err(error) if error.status == Some(412) => {
                    let remote = item
                        .provider_event_id
                        .as_deref()
                        .and_then(|provider_id| {
                            self.request_with_refresh(&subject, access_token, |token| {
                                self.api
                                    .get_event(token, &item.provider_calendar_id, provider_id)
                            })
                            .ok()
                        })
                        .and_then(|event| map_event(event, false).ok());
                    self.database.with(|connection| {
                        repository::record_outbox_conflict(connection, &item, remote.as_ref())
                    })?;
                    changes.updated += 1;
                }
                Err(error) if matches!(error.status, Some(400 | 403 | 404)) => {
                    self.database.with(|connection| {
                        repository::fail_outbox(connection, &item, "failed", None)
                    })?;
                }
                Err(error) if error.reason.as_deref() == Some("tokenRefreshUnavailable") => {
                    self.database.with(|connection| {
                        repository::fail_outbox(connection, &item, "retry", error.retry_after)
                    })?;
                    return Err(api_error(error));
                }
                Err(error) if error.status == Some(401) => {
                    self.database.with(|connection| {
                        repository::fail_outbox(connection, &item, "retry", error.retry_after)
                    })?;
                    return Err(api_error(error));
                }
                Err(error) => {
                    self.database.with(|connection| {
                        repository::fail_outbox(connection, &item, "retry", error.retry_after)
                    })?;
                }
            }
        }
        Ok(())
    }

    fn sync_calendar(
        &self,
        access_token: &mut String,
        target: &SyncTarget,
        changes: &mut EventChanges,
    ) -> Result<()> {
        let mut full = target.sync_token.is_none();
        let mut generation = if full {
            self.database
                .with(|connection| repository::begin_full_sync(connection, target))?
        } else {
            target.generation
        };
        let mut sync_token = target.sync_token.as_deref();
        let subject = self
            .database
            .with(|connection| repository::account_subject(connection, &target.account_id))?;
        for attempt in 0..=1 {
            let mut page_token: Option<String> = None;
            let mut pages = 0;
            loop {
                pages += 1;
                if pages > MAX_PAGES {
                    return Err(Error::Invalid(
                        "Google calendar exceeded the synchronization page limit.",
                    ));
                }
                let page = match self.request_with_refresh(&subject, access_token, |token| {
                    self.api.list_events_page(
                        token,
                        &target.provider_calendar_id,
                        sync_token,
                        page_token.as_deref(),
                    )
                }) {
                    Ok(page) => page,
                    Err(error) if error.status == Some(410) && !full && attempt == 0 => {
                        full = true;
                        generation = self
                            .database
                            .with(|connection| repository::begin_full_sync(connection, target))?;
                        sync_token = None;
                        break;
                    }
                    Err(error) => {
                        if let Some(delay) = error.retry_after {
                            self.database.with(|connection| {
                                repository::set_retry_after(connection, target, delay)
                            })?;
                        }
                        return Err(api_error(error));
                    }
                };
                let next_page = page.next_page_token.clone();
                let next_sync = page.next_sync_token;
                let mut mapped = Vec::with_capacity(page.items.len());
                for event in page.items {
                    mapped.push(
                        map_event(event, target.access_level == "freeBusyReader")
                            .map_err(|_| Error::Invalid("Google returned an invalid event."))?,
                    );
                }
                changes.add(self.database.with(|connection| {
                    repository::persist_page(connection, target, generation, mapped)
                })?);
                if let Some(next) = next_page {
                    page_token = Some(next);
                    continue;
                }
                let token = next_sync.ok_or(Error::Invalid(
                    "Google did not return a synchronization cursor.",
                ))?;
                changes.add(self.database.with(|connection| {
                    repository::finish_sync(connection, target, generation, &token, full)
                })?);
                return Ok(());
            }
        }
        Err(Error::Invalid(
            "Google synchronization cursor expired repeatedly.",
        ))
    }

    fn request_with_refresh<T>(
        &self,
        subject: &str,
        access_token: &mut String,
        request: impl Fn(&str) -> std::result::Result<T, GoogleApiError>,
    ) -> std::result::Result<T, GoogleApiError> {
        match request(access_token) {
            Err(error) if error.status == Some(401) => {
                let Some(tokens) = &self.tokens else {
                    return Err(error);
                };
                tokens.invalidate(subject);
                match tokens.access_token(subject) {
                    Ok(refreshed) => {
                        *access_token = refreshed;
                        match request(access_token) {
                            Err(retry_error) if retry_error.status == Some(401) => {
                                if let Ok(account_id) = self.database.with(|connection| {
                                    connection.query_row(
                                        "SELECT id FROM accounts WHERE provider_subject = ?1 AND provider = 'google'",
                                        [subject],
                                        |row| row.get::<_, String>(0),
                                    ).map_err(Into::into)
                                }) {
                                    let _ = self.database.with(|connection| repository::mark_reconnect_required(connection, &account_id));
                                }
                                Err(retry_error)
                            }
                            result => result,
                        }
                    }
                    Err(TokenFailure::ReconnectRequired) => {
                        if let Ok(account_id) = self.database.with(|connection| {
                            connection.query_row(
                                "SELECT id FROM accounts WHERE provider_subject = ?1 AND provider = 'google'",
                                [subject],
                                |row| row.get::<_, String>(0),
                            ).map_err(Into::into)
                        }) {
                            let _ = self.database.with(|connection| repository::mark_reconnect_required(connection, &account_id));
                        }
                        Err(error)
                    }
                    Err(TokenFailure::TemporarilyUnavailable) => Err(GoogleApiError {
                        status: None,
                        reason: Some("tokenRefreshUnavailable".to_owned()),
                        retry_after: None,
                    }),
                }
            }
            result => result,
        }
    }

    pub fn status(&self, target: &SyncTarget) -> Result<SyncStatus> {
        self.database.with(|connection| {
            let (last_success_at, last_attempt_at, error): (Option<String>, Option<String>, Option<String>) = connection.query_row(
                "SELECT last_success_at, last_attempt_at, last_error_code FROM calendar_sync_state WHERE calendar_id = ?1",
                [&target.calendar_id],
                |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
            ).optional()?.unwrap_or((None, None, None));
            let pending = connection.query_row(
                "SELECT count(*) FROM sync_outbox WHERE account_id = ?1 AND calendar_id = ?2 AND status IN ('pending', 'retry', 'processing', 'failed')",
                rusqlite::params![target.account_id, target.calendar_id], |row| row.get::<_, u32>(0),
            )?;
            let conflicts = connection.query_row(
                "SELECT count(*) FROM sync_conflicts WHERE account_id = ?1 AND calendar_id = ?2",
                rusqlite::params![target.account_id, target.calendar_id], |row| row.get::<_, u32>(0),
            )?;
            Ok(SyncStatus { account_id: target.account_id.clone(), calendar_id: target.calendar_id.clone(), last_success_at, last_attempt_at, error, pending_count: pending, conflict_count: conflicts })
        })
    }

    pub fn account_status(&self, account_id: &str) -> Result<Vec<SyncStatus>> {
        let targets = self
            .database
            .with(|connection| repository::targets(connection, account_id))?;
        targets.iter().map(|target| self.status(target)).collect()
    }
}

fn api_error(error: GoogleApiError) -> Error {
    let category = match (error.status, error.reason.as_deref()) {
        (_, Some("tokenRefreshUnavailable")) => "token_refresh",
        (None, _) => "network",
        (Some(401), _) | (_, Some("authError" | "invalidCredentials")) => "authentication",
        (Some(403), Some("rateLimitExceeded" | "userRateLimitExceeded")) | (Some(429), _) => {
            "rate_limit"
        }
        (Some(403), _) => "permission",
        (Some(400), _) => "validation",
        (Some(404), _) => "missing_resource",
        (Some(410), _) => "expired_cursor",
        (Some(412), _) => "conflict",
        (Some(500..=599), _) => "server",
        _ => "provider",
    };
    eprintln!(
        "[yellowey] sync provider error http_status={:?} category={category}",
        error.status
    );
    match (error.status, error.reason.as_deref()) {
        (Some(401), _) | (_, Some("authError" | "invalidCredentials")) => {
            Error::Invalid("Google authorization expired.")
        }
        (_, Some("tokenRefreshUnavailable")) => {
            Error::Invalid("Google token refresh is temporarily unavailable.")
        }
        (Some(403), Some("rateLimitExceeded" | "userRateLimitExceeded")) => {
            Error::Invalid("Google Calendar is rate limited. Try again later.")
        }
        (Some(403), _) => Error::Invalid("Google denied access to this calendar."),
        (Some(404), _) => Error::Invalid("This Google calendar is no longer available."),
        (Some(410), _) => Error::Invalid("Google synchronization cursor expired."),
        (Some(412), _) => Error::Invalid("Google event changed during synchronization."),
        (Some(429), _) => Error::Invalid("Google Calendar is rate limited. Try again later."),
        (Some(400), _) => Error::Invalid("Google rejected the calendar request."),
        _ => Error::Storage,
    }
}

fn is_account_wide(error: &Error) -> bool {
    matches!(
        error,
        Error::Invalid("Google authorization expired.")
            | Error::Invalid("Google token refresh is temporarily unavailable.")
            | Error::Invalid("Google Calendar is rate limited. Try again later.")
    )
}

fn record_target_error(database: &Database, target: &SyncTarget, error: &Error) {
    let code = match error {
        Error::Invalid(message) => *message,
        _ => "Google synchronization failed.",
    };
    let _ = database.with(|connection| repository::record_error(connection, target, code));
}

fn stable_google_event_id(local_id: &str) -> Result<String> {
    let id = uuid::Uuid::parse_str(local_id)
        .map_err(|_| Error::Invalid("Invalid local event identifier."))?
        .simple()
        .to_string();
    Ok(id.to_ascii_lowercase())
}

pub(super) fn map_event(
    event: GoogleEvent,
    free_busy: bool,
) -> std::result::Result<RemoteEvent, ()> {
    if event.id.is_empty() || event.id.len() > 1024 {
        return Err(());
    }
    let payload = if free_busy {
        serde_json::json!({
            "id": &event.id,
            "status": &event.status,
            "etag": &event.etag,
            "start": &event.start,
            "end": &event.end,
            "recurringEventId": &event.recurring_event_id,
            "originalStartTime": &event.original_start_time,
        })
    } else {
        serde_json::to_value(&event).map_err(|_| ())?
    };
    let deleted = event.status.as_deref() == Some("cancelled");
    let content = if deleted {
        None
    } else {
        let start = event.start.as_ref().ok_or(())?;
        let end = event.end.as_ref().ok_or(())?;
        let (all_day, starts_at, ends_at) = map_range(start, end).ok_or(())?;
        let input = EventInput {
            calendar_id: None,
            title: if free_busy {
                "Busy".to_owned()
            } else {
                event.summary.unwrap_or_else(|| "(No title)".to_owned())
            },
            all_day,
            starts_at,
            ends_at,
            location: if free_busy { None } else { event.location },
            description: if free_busy { None } else { event.description },
        };
        Some(crate::events::validation::validate_event(input).map_err(|_| ())?)
    };
    let recurrence = event
        .recurrence
        .as_ref()
        .and_then(|value| serde_json::to_string(value).ok());
    Ok(RemoteEvent {
        provider_event_id: event.id,
        etag: event.etag,
        payload: serde_json::to_string(&payload).map_err(|_| ())?,
        recurrence,
        content,
        deleted,
        created_at: event.created,
        updated_at: event.updated,
    })
}

fn remote_matches(record: &ConflictRecord, current: Option<&RemoteEvent>) -> Result<bool> {
    let expected = record
        .remote_value
        .as_deref()
        .map(|raw| serde_json::from_str::<GoogleEvent>(raw).map_err(|_| Error::Storage))
        .transpose()?
        .map(|event| event.status.as_deref() != Some("cancelled"))
        .unwrap_or(false);
    let current_exists = current.is_some_and(|event| !event.deleted);
    if expected != current_exists {
        return Ok(false);
    }
    if !expected {
        return Ok(true);
    }
    Ok(record.remote_etag.is_some()
        && current.and_then(|event| event.etag.as_ref()) == record.remote_etag.as_ref())
}

fn map_range(
    start: &GoogleEventDateTime,
    end: &GoogleEventDateTime,
) -> Option<(bool, String, String)> {
    match (&start.date, &end.date, &start.date_time, &end.date_time) {
        (Some(start), Some(end), None, None) => Some((true, start.clone(), end.clone())),
        (None, None, Some(start), Some(end)) => Some((
            false,
            normalize_google_timestamp(start)?,
            normalize_google_timestamp(end)?,
        )),
        _ => None,
    }
}

fn normalize_google_timestamp(value: &str) -> Option<String> {
    let timestamp =
        time::OffsetDateTime::parse(value, &time::format_description::well_known::Rfc3339)
            .ok()?
            .to_offset(time::UtcOffset::UTC);
    Some(crate::events::validation::format_timestamp(timestamp))
}

#[cfg(test)]
mod tests {
    use std::{path::PathBuf, sync::Arc, thread};

    use tiny_http::{Response, Server};
    use uuid::Uuid;

    use super::SyncEngine;
    use super::{map_event, map_range, stable_google_event_id};
    use crate::providers::google::{GoogleEvent, GoogleEventDateTime};
    use serde_json::json;

    struct TempDatabase(PathBuf);

    impl TempDatabase {
        fn new() -> Self {
            Self(std::env::temp_dir().join(format!("yellowey-sync-{}", Uuid::new_v4())))
        }

        fn path(&self) -> PathBuf {
            self.0.join("calendar.sqlite3")
        }
    }

    impl Drop for TempDatabase {
        fn drop(&mut self) {
            let _ = std::fs::remove_dir_all(&self.0);
        }
    }

    fn add_google_calendar(
        database: &crate::database::Database,
        subject: &str,
        email: &str,
        provider_calendar_id: &str,
    ) -> (String, String) {
        let account = database
            .with(|connection| {
                crate::accounts::repository::upsert_google(connection, subject, email, None)
            })
            .unwrap();
        database
            .with(|connection| {
                crate::calendars::repository::sync_google(
                    connection,
                    &account.id,
                    vec![crate::calendars::model::ExternalCalendar {
                        provider_calendar_id: provider_calendar_id.to_owned(),
                        name: provider_calendar_id.to_owned(),
                        access_level: crate::calendars::model::AccessLevel::Writer,
                        color: None,
                    }],
                )
            })
            .unwrap();
        let calendar_id = database
            .with(|connection| {
                connection
                    .query_row(
                        "SELECT id FROM calendars WHERE account_id = ?1",
                        [&account.id],
                        |row| row.get::<_, String>(0),
                    )
                    .map_err(Into::into)
            })
            .unwrap();
        (account.id, calendar_id)
    }

    #[test]
    fn syncs_pages_updates_deletions_without_duplicates_and_survives_restart() {
        let server = Server::http("127.0.0.1:0").unwrap();
        let address = server.server_addr().to_ip().unwrap();
        let worker = thread::spawn(move || {
            let responses = [
                (
                    "maxResults=2500",
                    r#"{"items":[{"id":"one","etag":"a","status":"confirmed","summary":"First","start":{"date":"2026-12-07"},"end":{"date":"2026-12-08"}}],"nextPageToken":"page-two"}"#,
                ),
                (
                    "pageToken=page-two",
                    r#"{"items":[{"id":"two","etag":"b","status":"confirmed","summary":"Second","start":{"date":"2026-12-08"},"end":{"date":"2026-12-09"}},{"id":"three","etag":"c","status":"confirmed","summary":"Third","start":{"date":"2026-12-09"},"end":{"date":"2026-12-10"}}],"nextSyncToken":"token-one"}"#,
                ),
                (
                    "syncToken=token-one",
                    r#"{"items":[{"id":"one","etag":"a2","status":"confirmed","summary":"Renamed","start":{"date":"2026-12-07"},"end":{"date":"2026-12-08"}}],"nextSyncToken":"token-two"}"#,
                ),
                (
                    "syncToken=token-two",
                    r#"{"items":[{"id":"two","etag":"b2","status":"cancelled"}],"nextSyncToken":"token-three"}"#,
                ),
            ];
            for (query, body) in responses {
                let request = server.recv().unwrap();
                assert!(request.url().contains(query));
                request.respond(Response::from_string(body)).unwrap();
            }
        });
        let temp = TempDatabase::new();
        let database = Arc::new(crate::database::Database::new(temp.path()));
        let account = database
            .with(|connection| {
                crate::accounts::repository::upsert_google(
                    connection,
                    "subject-1",
                    "person@example.com",
                    None,
                )
            })
            .unwrap();
        database
            .with(|connection| {
                crate::calendars::repository::sync_google(
                    connection,
                    &account.id,
                    vec![crate::calendars::model::ExternalCalendar {
                        provider_calendar_id: "calendar@example.com".to_owned(),
                        name: "Work".to_owned(),
                        access_level: crate::calendars::model::AccessLevel::Writer,
                        color: None,
                    }],
                )
            })
            .unwrap();
        let api = crate::providers::google::GoogleApi::with_base_url(
            &format!("http://{address}/calendar/v3/"),
            false,
        )
        .unwrap();
        let engine = SyncEngine::with_api(database.clone(), api);

        let initial_report = engine
            .sync_account_with_token(&account.id, "test-access-token")
            .unwrap();
        assert_eq!(initial_report.inserted, 3);
        assert_eq!(initial_report.outcome, super::SyncOutcome::Successful);
        let first = database.with(crate::events::repository::list).unwrap();
        assert_eq!(first.len(), 3);
        let stable_id = first
            .iter()
            .find(|event| event.content.title == "First")
            .unwrap()
            .id
            .clone();

        let update_report = engine
            .sync_account_with_token(&account.id, "test-access-token")
            .unwrap();
        assert_eq!(update_report.updated, 1);
        let updated = database.with(crate::events::repository::list).unwrap();
        assert_eq!(updated.len(), 3);
        let renamed = updated
            .iter()
            .find(|event| event.content.title == "Renamed")
            .unwrap();
        assert_eq!(renamed.id, stable_id);
        let links = database
            .with(|connection| {
                Ok(connection.query_row(
                    "SELECT count(*) FROM external_event_links",
                    [],
                    |row| row.get::<_, u32>(0),
                )?)
            })
            .unwrap();
        assert_eq!(links, 3);

        let delete_report = engine
            .sync_account_with_token(&account.id, "test-access-token")
            .unwrap();
        assert_eq!(delete_report.deleted, 1);
        assert_eq!(
            database
                .with(crate::events::repository::list)
                .unwrap()
                .len(),
            2
        );
        drop(engine);
        drop(database);
        let reopened = crate::database::Database::new(temp.path());
        assert_eq!(
            reopened
                .with(crate::events::repository::list)
                .unwrap()
                .len(),
            2
        );
        worker.join().unwrap();
    }

    #[test]
    fn outbox_creates_one_stable_remote_event_and_clears_after_reconciliation() {
        use tiny_http::Method;

        let server = Server::http("127.0.0.1:0").unwrap();
        let address = server.server_addr().to_ip().unwrap();
        let temp = TempDatabase::new();
        let database = Arc::new(crate::database::Database::new(temp.path()));
        let account = database
            .with(|connection| {
                crate::accounts::repository::upsert_google(
                    connection,
                    "subject-outbox",
                    "person@example.com",
                    None,
                )
            })
            .unwrap();
        database
            .with(|connection| {
                crate::calendars::repository::sync_google(
                    connection,
                    &account.id,
                    vec![crate::calendars::model::ExternalCalendar {
                        provider_calendar_id: "calendar@example.com".to_owned(),
                        name: "Work".to_owned(),
                        access_level: crate::calendars::model::AccessLevel::Writer,
                        color: None,
                    }],
                )
            })
            .unwrap();
        let calendar_id: String = database
            .with(|connection| {
                connection
                    .query_row(
                        "SELECT id FROM calendars WHERE account_id = ?1",
                        [&account.id],
                        |row| row.get(0),
                    )
                    .map_err(Into::into)
            })
            .unwrap();
        let event = database
            .with(|connection| {
                crate::events::repository::create(
                    connection,
                    crate::events::model::EventInput {
                        calendar_id: Some(calendar_id),
                        title: "Local-first".into(),
                        starts_at: "2026-12-07T09:00:00.000Z".into(),
                        ends_at: "2026-12-07T10:00:00.000Z".into(),
                        ..Default::default()
                    },
                )
            })
            .unwrap();
        database
            .with(|connection| {
                crate::events::repository::update(
                    connection,
                    &event.id,
                    crate::events::model::EventInput {
                        calendar_id: Some(event.calendar_id.clone()),
                        title: "Edited before sync".into(),
                        starts_at: "2026-12-07T09:00:00.000Z".into(),
                        ends_at: "2026-12-07T10:00:00.000Z".into(),
                        ..Default::default()
                    },
                )
            })
            .unwrap();
        drop(database);
        let database = Arc::new(crate::database::Database::new(temp.path()));
        let remote_id = stable_google_event_id(&event.id).unwrap();
        let worker = thread::spawn(move || {
            let get = server.recv().unwrap();
            assert_eq!(get.method(), &Method::Get);
            assert!(get.url().ends_with(&format!("/events/{remote_id}")));
            get.respond(Response::empty(404)).unwrap();
            let mut insert = server.recv().unwrap();
            assert_eq!(insert.method(), &Method::Post);
            let mut body = String::new();
            insert.as_reader().read_to_string(&mut body).unwrap();
            let request: serde_json::Value = serde_json::from_str(&body).unwrap();
            assert_eq!(request["id"], remote_id);
            assert_eq!(request["summary"], "Edited before sync");
            insert.respond(Response::from_string(format!(r#"{{"id":"{remote_id}","etag":"remote-v1","status":"confirmed","summary":"Edited before sync","start":{{"dateTime":"2026-12-07T09:00:00Z"}},"end":{{"dateTime":"2026-12-07T10:00:00Z"}}}}"#)).with_status_code(200)).unwrap();
            let list = server.recv().unwrap();
            assert_eq!(list.method(), &Method::Get);
            list.respond(Response::from_string(format!(r#"{{"items":[{{"id":"{remote_id}","etag":"remote-v1","status":"confirmed","summary":"Edited before sync","start":{{"dateTime":"2026-12-07T09:00:00Z"}},"end":{{"dateTime":"2026-12-07T10:00:00Z"}}}}],"nextSyncToken":"sync-1"}}"#)))
            .unwrap();
            let mut patch = server.recv().unwrap();
            assert_eq!(patch.method(), &Method::Patch);
            assert!(patch.headers().iter().any(
                |header| header.field.equiv("If-Match") && header.value.as_str() == "remote-v1"
            ));
            let mut body = String::new();
            patch.as_reader().read_to_string(&mut body).unwrap();
            assert!(body.contains("Updated"));
            patch.respond(Response::from_string(format!(r#"{{"id":"{remote_id}","etag":"remote-v2","status":"confirmed","summary":"Updated","start":{{"dateTime":"2026-12-07T09:00:00Z"}},"end":{{"dateTime":"2026-12-07T10:00:00Z"}}}}"#)).with_status_code(200)).unwrap();
            server
                .recv()
                .unwrap()
                .respond(Response::from_string(
                    r#"{"items":[],"nextSyncToken":"sync-2"}"#,
                ))
                .unwrap();
            let delete = server.recv().unwrap();
            assert_eq!(delete.method(), &Method::Delete);
            assert!(delete.headers().iter().any(
                |header| header.field.equiv("If-Match") && header.value.as_str() == "remote-v2"
            ));
            delete.respond(Response::empty(204)).unwrap();
            server
                .recv()
                .unwrap()
                .respond(Response::from_string(
                    r#"{"items":[],"nextSyncToken":"sync-3"}"#,
                ))
                .unwrap();
        });
        let api = crate::providers::google::GoogleApi::with_base_url(
            &format!("http://{address}/calendar/v3/"),
            false,
        )
        .unwrap();
        let engine = SyncEngine::with_api(database.clone(), api);
        engine
            .sync_account_with_token(&account.id, "test-token")
            .unwrap();
        let state = database
            .with(|connection| {
                Ok((
                    connection.query_row(
                        "SELECT count(*) FROM external_event_links WHERE event_id = ?1",
                        [&event.id],
                        |row| row.get::<_, u32>(0),
                    )?,
                    connection.query_row(
                        "SELECT count(*) FROM sync_outbox WHERE event_id = ?1",
                        [&event.id],
                        |row| row.get::<_, u32>(0),
                    )?,
                ))
            })
            .unwrap();
        assert_eq!(state, (1, 0));
        database
            .with(|connection| {
                crate::events::repository::update(
                    connection,
                    &event.id,
                    crate::events::model::EventInput {
                        calendar_id: Some(event.calendar_id.clone()),
                        title: "Updated".into(),
                        starts_at: "2026-12-07T09:00:00.000Z".into(),
                        ends_at: "2026-12-07T10:00:00.000Z".into(),
                        ..Default::default()
                    },
                )
            })
            .unwrap();
        engine
            .sync_account_with_token(&account.id, "test-token")
            .unwrap();
        assert_eq!(
            database.with(crate::events::repository::list).unwrap()[0]
                .content
                .title,
            "Updated"
        );
        database
            .with(|connection| crate::events::repository::delete(connection, &event.id))
            .unwrap();
        engine
            .sync_account_with_token(&account.id, "test-token")
            .unwrap();
        assert!(
            database
                .with(crate::events::repository::list)
                .unwrap()
                .is_empty()
        );
        worker.join().unwrap();
    }

    #[test]
    fn maps_all_day_timed_cancelled_and_recurring_provider_events() {
        let all_day: GoogleEvent = serde_json::from_value(json!({
            "id": "all-day", "status": "confirmed", "summary": "Trip",
            "start": {"date": "2026-12-07"}, "end": {"date": "2026-12-09"},
            "recurrence": ["RRULE:FREQ=DAILY;COUNT=3"]
        }))
        .unwrap();
        let mapped = map_event(all_day, false).unwrap();
        assert!(mapped.content.unwrap().all_day);
        assert_eq!(
            mapped.recurrence.as_deref(),
            Some("[\"RRULE:FREQ=DAILY;COUNT=3\"]")
        );

        let cancelled: GoogleEvent =
            serde_json::from_value(json!({"id":"gone","status":"cancelled"})).unwrap();
        assert!(map_event(cancelled, false).unwrap().content.is_none());

        let start = GoogleEventDateTime {
            date: None,
            date_time: Some("2026-12-07T09:00:00+01:00".into()),
            time_zone: Some("Europe/Prague".into()),
            extra: Default::default(),
        };
        let end = GoogleEventDateTime {
            date: None,
            date_time: Some("2026-12-07T10:00:00+01:00".into()),
            time_zone: Some("Europe/Prague".into()),
            extra: Default::default(),
        };
        assert_eq!(
            map_range(&start, &end).unwrap(),
            (
                false,
                "2026-12-07T08:00:00.000Z".into(),
                "2026-12-07T09:00:00.000Z".into()
            )
        );
    }

    #[test]
    fn malformed_event_does_not_delete_cached_event_or_advance_cursor() {
        let server = Server::http("127.0.0.1:0").unwrap();
        let address = server.server_addr().to_ip().unwrap();
        let worker = thread::spawn(move || {
            let first = server.recv().unwrap();
            first.respond(Response::from_string(
                r#"{"items":[{"id":"kept","etag":"v1","summary":"Cached","start":{"date":"2026-12-07"},"end":{"date":"2026-12-08"}}],"nextSyncToken":"cursor-v1"}"#,
            )).unwrap();
            let next = server.recv().unwrap();
            assert!(next.url().contains("syncToken=cursor-v1"));
            next.respond(Response::from_string(
                r#"{"items":[{"id":"kept","etag":"v2","summary":"Malformed"}],"nextSyncToken":"cursor-v2"}"#,
            )).unwrap();
        });
        let temp = TempDatabase::new();
        let database = Arc::new(crate::database::Database::new(temp.path()));
        let (account_id, _) = add_google_calendar(
            &database,
            "subject-malformed",
            "malformed@example.com",
            "calendar-malformed",
        );
        let api = crate::providers::google::GoogleApi::with_base_url(
            &format!("http://{address}/calendar/v3/"),
            false,
        )
        .unwrap();
        let engine = SyncEngine::with_api(database.clone(), api);
        engine
            .sync_account_with_token(&account_id, "test-token")
            .unwrap();
        let last_success: String = database
            .with(|connection| {
                connection
                    .query_row(
                        "SELECT last_success_at FROM calendar_sync_state",
                        [],
                        |row| row.get(0),
                    )
                    .map_err(Into::into)
            })
            .unwrap();
        let failed = engine
            .sync_account_with_token(&account_id, "test-token")
            .unwrap();
        assert_eq!(failed.outcome, super::SyncOutcome::Failed);
        let events = database.with(crate::events::repository::list).unwrap();
        assert_eq!(events.len(), 1);
        assert_eq!(events[0].content.title, "Cached");
        let cursor: String = database
            .with(|connection| {
                connection
                    .query_row("SELECT sync_token FROM calendar_sync_state", [], |row| {
                        row.get(0)
                    })
                    .map_err(Into::into)
            })
            .unwrap();
        assert_eq!(cursor, "cursor-v1");
        let after_failure: String = database
            .with(|connection| {
                connection
                    .query_row(
                        "SELECT last_success_at FROM calendar_sync_state",
                        [],
                        |row| row.get(0),
                    )
                    .map_err(Into::into)
            })
            .unwrap();
        assert_eq!(after_failure, last_success);
        worker.join().unwrap();
    }

    #[test]
    fn expired_cursor_rebuilds_calendar_without_replacing_local_identity() {
        let server = Server::http("127.0.0.1:0").unwrap();
        let address = server.server_addr().to_ip().unwrap();
        let worker = thread::spawn(move || {
            let initial = server.recv().unwrap();
            assert!(!initial.url().contains("syncToken="));
            initial.respond(Response::from_string(
                r#"{"items":[{"id":"stable-remote","etag":"v1","summary":"Before rebuild","start":{"date":"2026-12-07"},"end":{"date":"2026-12-08"}}],"nextSyncToken":"cursor-v1"}"#,
            )).unwrap();
            let expired = server.recv().unwrap();
            assert!(expired.url().contains("syncToken=cursor-v1"));
            expired
                .respond(Response::from_string("{}").with_status_code(410))
                .unwrap();
            let rebuild = server.recv().unwrap();
            assert!(!rebuild.url().contains("syncToken="));
            rebuild.respond(Response::from_string(
                r#"{"items":[{"id":"stable-remote","etag":"v2","summary":"After rebuild","start":{"date":"2026-12-07"},"end":{"date":"2026-12-08"}}],"nextSyncToken":"cursor-v2"}"#,
            )).unwrap();
        });
        let temp = TempDatabase::new();
        let database = Arc::new(crate::database::Database::new(temp.path()));
        let (account_id, _) = add_google_calendar(
            &database,
            "subject-expired-cursor",
            "cursor@example.com",
            "calendar-expired-cursor",
        );
        let api = crate::providers::google::GoogleApi::with_base_url(
            &format!("http://{address}/calendar/v3/"),
            false,
        )
        .unwrap();
        let engine = SyncEngine::with_api(database.clone(), api);
        engine
            .sync_account_with_token(&account_id, "test-token")
            .unwrap();
        let event_id = database
            .with(|connection| {
                connection
                    .query_row("SELECT id FROM events", [], |row| row.get::<_, String>(0))
                    .map_err(Into::into)
            })
            .unwrap();

        let report = engine
            .sync_account_with_token(&account_id, "test-token")
            .unwrap();

        assert_eq!(report.outcome, super::SyncOutcome::Successful);
        assert_eq!(report.updated, 1);
        let events = database.with(crate::events::repository::list).unwrap();
        assert_eq!(events.len(), 1);
        assert_eq!(events[0].id, event_id);
        assert_eq!(events[0].content.title, "After rebuild");
        let cursor: String = database
            .with(|connection| {
                connection
                    .query_row("SELECT sync_token FROM calendar_sync_state", [], |row| {
                        row.get(0)
                    })
                    .map_err(Into::into)
            })
            .unwrap();
        assert_eq!(cursor, "cursor-v2");
        worker.join().unwrap();
    }

    #[test]
    fn committed_pages_are_reported_when_a_later_page_fails() {
        let server = Server::http("127.0.0.1:0").unwrap();
        let address = server.server_addr().to_ip().unwrap();
        let worker = thread::spawn(move || {
            let first = server.recv().unwrap();
            first.respond(Response::from_string(
                r#"{"items":[{"id":"committed","etag":"v1","summary":"Committed","start":{"date":"2026-12-07"},"end":{"date":"2026-12-08"}}],"nextPageToken":"second"}"#,
            )).unwrap();
            let second = server.recv().unwrap();
            second.respond(Response::from_string(
                r#"{"items":[{"id":"invalid","summary":"Missing dates"}],"nextSyncToken":"must-not-commit"}"#,
            )).unwrap();
        });
        let temp = TempDatabase::new();
        let database = Arc::new(crate::database::Database::new(temp.path()));
        let (account_id, _) = add_google_calendar(
            &database,
            "subject-partial-page",
            "partial@example.com",
            "calendar-partial-page",
        );
        let api = crate::providers::google::GoogleApi::with_base_url(
            &format!("http://{address}/calendar/v3/"),
            false,
        )
        .unwrap();
        let engine = SyncEngine::with_api(database.clone(), api);
        let report = engine
            .sync_account_with_token(&account_id, "test-token")
            .unwrap();
        assert_eq!(report.outcome, super::SyncOutcome::Failed);
        assert!(report.changed);
        assert!(report.sqlite_committed);
        assert_eq!(report.inserted, 1);
        assert_eq!(
            database
                .with(crate::events::repository::list)
                .unwrap()
                .len(),
            1
        );
        let cursor: Option<String> = database
            .with(|connection| {
                connection
                    .query_row("SELECT sync_token FROM calendar_sync_state", [], |row| {
                        row.get(0)
                    })
                    .map_err(Into::into)
            })
            .unwrap();
        assert_eq!(cursor, None);
        worker.join().unwrap();
    }

    #[test]
    fn forbidden_calendar_does_not_block_healthy_calendars() {
        let server = Server::http("127.0.0.1:0").unwrap();
        let address = server.server_addr().to_ip().unwrap();
        let worker = thread::spawn(move || {
            for _ in 0..2 {
                let request = server.recv().unwrap();
                if request.url().contains("calendar-bad") {
                    request
                        .respond(
                            Response::from_string(
                                r#"{"error":{"errors":[{"reason":"forbidden"}]}}"#,
                            )
                            .with_status_code(403),
                        )
                        .unwrap();
                } else {
                    request.respond(Response::from_string(
                        r#"{"items":[{"id":"healthy","etag":"h1","summary":"Healthy","start":{"date":"2026-12-07"},"end":{"date":"2026-12-08"}}],"nextSyncToken":"healthy-cursor"}"#,
                    )).unwrap();
                }
            }
        });
        let temp = TempDatabase::new();
        let database = Arc::new(crate::database::Database::new(temp.path()));
        let account = database
            .with(|connection| {
                crate::accounts::repository::upsert_google(
                    connection,
                    "subject-two-calendars",
                    "two@example.com",
                    None,
                )
            })
            .unwrap();
        database
            .with(|connection| {
                crate::calendars::repository::sync_google(
                    connection,
                    &account.id,
                    ["calendar-bad", "calendar-good"]
                        .into_iter()
                        .map(|id| crate::calendars::model::ExternalCalendar {
                            provider_calendar_id: id.to_owned(),
                            name: id.to_owned(),
                            access_level: crate::calendars::model::AccessLevel::Writer,
                            color: None,
                        })
                        .collect(),
                )
            })
            .unwrap();
        let api = crate::providers::google::GoogleApi::with_base_url(
            &format!("http://{address}/calendar/v3/"),
            false,
        )
        .unwrap();
        let engine = SyncEngine::with_api(database.clone(), api);
        let report = engine
            .sync_account_with_token(&account.id, "test-token")
            .unwrap();
        assert_eq!(
            report.outcome,
            super::SyncOutcome::PartiallySuccessful,
            "{report:?}"
        );
        assert_eq!(report.successful_calendars, 1);
        assert_eq!(
            database
                .with(crate::events::repository::list)
                .unwrap()
                .len(),
            1
        );
        worker.join().unwrap();
    }

    #[test]
    fn one_failed_account_does_not_block_other_accounts() {
        use crate::accounts::{
            credentials::{CredentialError, CredentialStore},
            token::{GoogleTokenManager, TokenFailure, TokenGrant, TokenRefresher},
        };

        struct Credentials;
        impl CredentialStore for Credentials {
            fn get(&self, _: &str) -> Result<String, CredentialError> {
                Ok("refresh".into())
            }
            fn save(&self, _: &str, _: &str) -> Result<(), CredentialError> {
                Ok(())
            }
            fn remove(&self, _: &str) -> Result<(), CredentialError> {
                Ok(())
            }
        }
        struct Refresher;
        impl TokenRefresher for Refresher {
            fn refresh(&self, _: &str) -> Result<crate::accounts::token::TokenGrant, TokenFailure> {
                Ok(TokenGrant {
                    access_token: "test-token".into(),
                    expires_in: std::time::Duration::from_secs(3600),
                    refresh_token: None,
                })
            }
        }

        let server = Server::http("127.0.0.1:0").unwrap();
        let address = server.server_addr().to_ip().unwrap();
        let worker = thread::spawn(move || {
            for _ in 0..2 {
                let request = server.recv().unwrap();
                if request.url().contains("calendar-first") {
                    request
                        .respond(Response::from_string("{} ").with_status_code(403))
                        .unwrap();
                } else {
                    request.respond(Response::from_string(
                        r#"{"items":[{"id":"other-account-event","etag":"v1","summary":"Other account","start":{"date":"2026-12-07"},"end":{"date":"2026-12-08"}}],"nextSyncToken":"other-cursor"}"#,
                    )).unwrap();
                }
            }
        });
        let temp = TempDatabase::new();
        let database = Arc::new(crate::database::Database::new(temp.path()));
        add_google_calendar(
            &database,
            "subject-first",
            "first@example.com",
            "calendar-first",
        );
        add_google_calendar(
            &database,
            "subject-second",
            "second@example.com",
            "calendar-second",
        );
        let api = crate::providers::google::GoogleApi::with_base_url(
            &format!("http://{address}/calendar/v3/"),
            false,
        )
        .unwrap();
        let tokens = Arc::new(GoogleTokenManager::new(
            Arc::new(Credentials),
            Arc::new(Refresher),
        ));
        let engine = SyncEngine::with_api_and_tokens(database.clone(), api, tokens);
        let report = engine.sync_all_connected().unwrap();
        assert_eq!(
            report.outcome,
            super::SyncOutcome::PartiallySuccessful,
            "{report:?}"
        );
        assert_eq!(report.successful_calendars, 1);
        assert_eq!(
            database
                .with(crate::events::repository::list)
                .unwrap()
                .len(),
            1
        );
        worker.join().unwrap();
    }

    #[test]
    fn unauthorized_read_refreshes_once_before_requiring_reconnection() {
        use std::sync::atomic::{AtomicUsize, Ordering};

        use crate::accounts::{
            credentials::{CredentialError, CredentialStore},
            token::{GoogleTokenManager, TokenFailure, TokenGrant, TokenRefresher},
        };

        struct Credentials;
        impl CredentialStore for Credentials {
            fn get(&self, _: &str) -> Result<String, CredentialError> {
                Ok("refresh".into())
            }
            fn save(&self, _: &str, _: &str) -> Result<(), CredentialError> {
                Ok(())
            }
            fn remove(&self, _: &str) -> Result<(), CredentialError> {
                Ok(())
            }
        }
        struct Refresher(AtomicUsize);
        impl TokenRefresher for Refresher {
            fn refresh(&self, _: &str) -> Result<TokenGrant, TokenFailure> {
                let number = self.0.fetch_add(1, Ordering::SeqCst);
                Ok(TokenGrant {
                    access_token: if number == 0 { "expired" } else { "fresh" }.into(),
                    expires_in: std::time::Duration::from_secs(3600),
                    refresh_token: None,
                })
            }
        }

        let server = Server::http("127.0.0.1:0").unwrap();
        let address = server.server_addr().to_ip().unwrap();
        let worker = thread::spawn(move || {
            let expired = server.recv().unwrap();
            assert_eq!(
                expired
                    .headers()
                    .iter()
                    .find(|header| header.field.equiv("authorization"))
                    .unwrap()
                    .value
                    .as_str(),
                "Bearer expired"
            );
            expired
                .respond(Response::from_string("{}").with_status_code(401))
                .unwrap();
            let fresh = server.recv().unwrap();
            assert_eq!(
                fresh
                    .headers()
                    .iter()
                    .find(|header| header.field.equiv("authorization"))
                    .unwrap()
                    .value
                    .as_str(),
                "Bearer fresh"
            );
            fresh.respond(Response::from_string(
                r#"{"items":[{"id":"auth-recovered","etag":"v1","summary":"Recovered","start":{"date":"2026-12-07"},"end":{"date":"2026-12-08"}}],"nextSyncToken":"auth-cursor"}"#,
            )).unwrap();
        });
        let temp = TempDatabase::new();
        let database = Arc::new(crate::database::Database::new(temp.path()));
        let (account_id, _) = add_google_calendar(
            &database,
            "subject-auth",
            "auth@example.com",
            "calendar-auth",
        );
        let api = crate::providers::google::GoogleApi::with_base_url(
            &format!("http://{address}/calendar/v3/"),
            false,
        )
        .unwrap();
        let refresher = Arc::new(Refresher(AtomicUsize::new(0)));
        let tokens = Arc::new(GoogleTokenManager::new(
            Arc::new(Credentials),
            refresher.clone(),
        ));
        let engine = SyncEngine::with_api_and_tokens(database.clone(), api, tokens);
        let report = engine.sync_account(&account_id).unwrap();
        assert_eq!(report.outcome, super::SyncOutcome::Successful);
        assert_eq!(refresher.0.load(Ordering::SeqCst), 2);
        assert_eq!(
            database
                .with(crate::events::repository::list)
                .unwrap()
                .len(),
            1
        );
        worker.join().unwrap();
    }

    #[test]
    fn temporarily_unavailable_credentials_are_recoverable_not_revoked() {
        use crate::accounts::{
            credentials::{CredentialError, CredentialStore},
            token::{GoogleTokenManager, TokenFailure, TokenGrant, TokenRefresher},
        };

        struct Credentials;
        impl CredentialStore for Credentials {
            fn get(&self, _: &str) -> Result<String, CredentialError> {
                Err(CredentialError::Unavailable)
            }
            fn save(&self, _: &str, _: &str) -> Result<(), CredentialError> {
                Ok(())
            }
            fn remove(&self, _: &str) -> Result<(), CredentialError> {
                Ok(())
            }
        }
        struct Refresher;
        impl TokenRefresher for Refresher {
            fn refresh(&self, _: &str) -> Result<TokenGrant, TokenFailure> {
                panic!("the unavailable credential store must not be refreshed")
            }
        }

        let temp = TempDatabase::new();
        let database = Arc::new(crate::database::Database::new(temp.path()));
        let (account_id, _) = add_google_calendar(
            &database,
            "subject-transient-auth",
            "transient@example.com",
            "calendar-transient-auth",
        );
        let api = crate::providers::google::GoogleApi::new().unwrap();
        let tokens = Arc::new(GoogleTokenManager::new(
            Arc::new(Credentials),
            Arc::new(Refresher),
        ));
        let engine = SyncEngine::with_api_and_tokens(database.clone(), api, tokens);

        let report = engine.sync_account(&account_id).unwrap();

        assert_eq!(report.outcome, super::SyncOutcome::Failed);
        assert!(report.sqlite_committed);
        assert_eq!(
            report.statuses[0].error.as_deref(),
            Some("Google token refresh is temporarily unavailable.")
        );
        let status: String = database
            .with(|connection| {
                connection
                    .query_row(
                        "SELECT status FROM accounts WHERE id = ?1",
                        [&account_id],
                        |row| row.get(0),
                    )
                    .map_err(Into::into)
            })
            .unwrap();
        assert_eq!(status, "connected");
    }

    #[test]
    fn conflict_revalidation_requires_the_inspected_remote_etag() {
        let record = super::super::conflicts::ConflictRecord {
            id: "conflict".to_owned(),
            account_id: "account".to_owned(),
            calendar_id: "calendar".to_owned(),
            event_id: "event".to_owned(),
            revision: "revision".to_owned(),
            event_updated_at: "updated".to_owned(),
            remote_etag: Some("etag-1".to_owned()),
            local_value: "{}".to_owned(),
            remote_value: Some(
                r#"{"id":"remote","etag":"etag-1","status":"confirmed"}"#.to_owned(),
            ),
            provider_calendar_id: "provider-calendar".to_owned(),
            access_level: "writer".to_owned(),
            account_status: "connected".to_owned(),
            provider_event_id: Some("remote".to_owned()),
            outbox_id: None,
            resolution_status: "open".to_owned(),
        };
        let current = crate::sync::repository::RemoteEvent {
            provider_event_id: "remote".to_owned(),
            etag: Some("etag-2".to_owned()),
            payload: String::new(),
            recurrence: None,
            content: None,
            deleted: false,
            created_at: None,
            updated_at: None,
        };
        assert!(!super::remote_matches(&record, Some(&current)).unwrap());
        let unchanged = crate::sync::repository::RemoteEvent {
            etag: record.remote_etag.clone(),
            ..current
        };
        assert!(super::remote_matches(&record, Some(&unchanged)).unwrap());
        assert!(!super::remote_matches(&record, None).unwrap());
    }
}
