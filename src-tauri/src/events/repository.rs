use rusqlite::{Connection, OptionalExtension, Params, Row, params};
use time::OffsetDateTime;
use uuid::Uuid;

use super::model::{Event, EventInput};
use super::validation::{format_timestamp, validate_event, validate_id};
use crate::database::{Error, Result};

macro_rules! columns {
    () => {
        "id, title, all_day, COALESCE(start_date, starts_at), COALESCE(end_date, ends_at), location, description"
    };
}

pub fn list(connection: &mut Connection) -> Result<Vec<Event>> {
    let mut statement = connection.prepare(concat!("SELECT ", columns!(), " FROM events"))?;
    let events = statement
        .query_map([], read)?
        .collect::<rusqlite::Result<_>>()?;

    Ok(events)
}

pub fn create(connection: &mut Connection, input: EventInput) -> Result<Event> {
    let event = validate_event(input)?;
    let id = Uuid::new_v4().to_string();

    write(
        connection,
        concat!(
            "INSERT INTO events (id, title, all_day, start_date, end_date, starts_at, ends_at, ",
            "location, description, created_at, updated_at) VALUES (?1, ?2, ?3, ",
            "IIF(?3, ?4, NULL), IIF(?3, ?5, NULL), IIF(?3, NULL, ?4), IIF(?3, NULL, ?5), ",
            "?6, ?7, ?8, ?8) RETURNING ",
            columns!()
        ),
        params![
            id,
            event.title,
            event.all_day,
            event.starts_at,
            event.ends_at,
            event.location,
            event.description,
            format_timestamp(OffsetDateTime::now_utc()),
        ],
    )
}

pub fn update(connection: &mut Connection, id: &str, input: EventInput) -> Result<Event> {
    validate_id(id)?;
    let event = validate_event(input)?;

    write(
        connection,
        concat!(
            "UPDATE events SET title = ?2, all_day = ?3, ",
            "start_date = IIF(?3, ?4, NULL), end_date = IIF(?3, ?5, NULL), ",
            "starts_at = IIF(?3, NULL, ?4), ends_at = IIF(?3, NULL, ?5), ",
            "location = ?6, description = ?7, updated_at = ?8 WHERE id = ?1 RETURNING ",
            columns!()
        ),
        params![
            id,
            event.title,
            event.all_day,
            event.starts_at,
            event.ends_at,
            event.location,
            event.description,
            format_timestamp(OffsetDateTime::now_utc()),
        ],
    )
}

pub fn delete(connection: &mut Connection, id: &str) -> Result<()> {
    validate_id(id)?;

    match connection.execute("DELETE FROM events WHERE id = ?1", [id])? {
        0 => Err(Error::NotFound),
        _ => Ok(()),
    }
}

fn write(connection: &mut Connection, sql: &str, values: impl Params) -> Result<Event> {
    let transaction = connection.transaction()?;
    let event = transaction
        .query_row(sql, values, read)
        .optional()?
        .ok_or(Error::NotFound)?;
    transaction.commit()?;

    Ok(event)
}

fn read(row: &Row) -> rusqlite::Result<Event> {
    Ok(Event {
        id: row.get(0)?,
        content: EventInput {
            title: row.get(1)?,
            all_day: row.get(2)?,
            starts_at: row.get(3)?,
            ends_at: row.get(4)?,
            location: row.get(5)?,
            description: row.get(6)?,
        },
    })
}
