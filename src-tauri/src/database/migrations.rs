use rusqlite::{Connection, Transaction, TransactionBehavior};

use super::{Error, Result, diagnostics};

pub const MIGRATIONS: &[&str] = &[
    include_str!("../../migrations/0001_create_events.sql"),
    include_str!("../../migrations/0002_calendars_and_sync.sql"),
    include_str!("../../migrations/0003_sync_generation.sql"),
    include_str!("../../migrations/0004_outbox_processing.sql"),
    include_str!("../../migrations/0005_default_calendar_repair.sql"),
    include_str!("../../migrations/0006_sync_attempts.sql"),
    include_str!("../../migrations/0007_conflict_resolution.sql"),
    include_str!("../../migrations/0008_conflict_revision.sql"),
];

pub fn migrate(connection: &mut Connection, migrations: &[&str]) -> Result<()> {
    loop {
        let transaction = connection
            .transaction_with_behavior(TransactionBehavior::Immediate)
            .map_err(|error| migration_error("begin transaction", None, error))?;
        let version: u32 = transaction
            .pragma_query_value(None, "user_version", |row| row.get(0))
            .map_err(|error| migration_error("read schema version", None, error))?;

        let index = version as usize;
        if index > migrations.len() {
            return Err(Error::UnsupportedSchema);
        }

        let Some(sql) = migrations.get(index) else {
            return Ok(());
        };

        let number = version + 1;
        if number == 5 {
            ensure_default_column(&transaction, number)?;
        }
        transaction
            .execute_batch(sql)
            .map_err(|error| migration_error("execute SQL", Some(number), error))?;
        transaction
            .pragma_update(None, "user_version", number)
            .map_err(|error| migration_error("record schema version", Some(number), error))?;
        transaction
            .commit()
            .map_err(|error| migration_error("commit", Some(number), error))?;
    }
}

fn ensure_default_column(transaction: &Transaction<'_>, number: u32) -> Result<()> {
    let exists: bool = transaction
        .query_row(
            "SELECT EXISTS(SELECT 1 FROM pragma_table_info('calendars') WHERE name = 'is_default')",
            [],
            |row| row.get(0),
        )
        .map_err(|error| migration_error("inspect calendars columns", Some(number), error))?;
    if !exists {
        transaction
            .execute_batch(
                "ALTER TABLE calendars ADD COLUMN is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1));",
            )
            .map_err(|error| migration_error("add calendars.is_default", Some(number), error))?;
    }
    Ok(())
}

fn migration_error(stage: &'static str, number: Option<u32>, error: rusqlite::Error) -> Error {
    diagnostics::log_sqlite_failure(stage, number, &error);
    Error::from(error)
}
