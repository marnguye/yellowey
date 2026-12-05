use rusqlite::{Connection, TransactionBehavior};

use super::{Error, Result};

pub const MIGRATIONS: &[&str] = &[include_str!("../../migrations/0001_create_events.sql")];

pub fn migrate(connection: &mut Connection, migrations: &[&str]) -> Result<()> {
    loop {
        let transaction = connection.transaction_with_behavior(TransactionBehavior::Immediate)?;
        let version: u32 =
            transaction.pragma_query_value(None, "user_version", |row| row.get(0))?;

        let index = version as usize;
        if index > migrations.len() {
            return Err(Error::UnsupportedSchema);
        }

        let Some(sql) = migrations.get(index) else {
            return Ok(());
        };

        transaction.execute_batch(sql)?;
        transaction.pragma_update(None, "user_version", version + 1)?;
        transaction.commit()?;
    }
}
