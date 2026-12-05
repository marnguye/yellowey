use std::sync::Arc;

use rusqlite::Connection;
use tauri::State;

use super::model::{Event, EventInput};
use super::repository;
use crate::commands::app_info::IpcError;
use crate::database::{Database, Error, Result};

type Store<'a> = State<'a, Arc<Database>>;

#[tauri::command]
pub async fn list_events(database: Store<'_>) -> std::result::Result<Vec<Event>, IpcError> {
    run(database, repository::list).await
}

#[tauri::command]
pub async fn create_event(
    database: Store<'_>,
    input: EventInput,
) -> std::result::Result<Event, IpcError> {
    run(database, |connection| repository::create(connection, input)).await
}

#[tauri::command]
pub async fn update_event(
    database: Store<'_>,
    id: String,
    input: EventInput,
) -> std::result::Result<Event, IpcError> {
    run(database, move |connection| {
        repository::update(connection, &id, input)
    })
    .await
}

#[tauri::command]
pub async fn delete_event(database: Store<'_>, id: String) -> std::result::Result<(), IpcError> {
    run(database, move |connection| {
        repository::delete(connection, &id)
    })
    .await
}

async fn run<T: Send + 'static>(
    database: Store<'_>,
    operation: impl FnOnce(&mut Connection) -> Result<T> + Send + 'static,
) -> std::result::Result<T, IpcError> {
    let database = Arc::clone(&database);

    tauri::async_runtime::spawn_blocking(move || database.with(operation))
        .await
        .map_err(|_| Error::Storage)
        .and_then(|result| result)
        .map_err(IpcError::from)
}
