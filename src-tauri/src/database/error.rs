use crate::commands::app_info::IpcError;

#[derive(Debug)]
pub enum Error {
    Invalid(&'static str),
    NotFound,
    Conflict,
    Busy,
    UnsupportedSchema,
    Storage,
}

pub type Result<T> = std::result::Result<T, Error>;

impl From<rusqlite::Error> for Error {
    fn from(_: rusqlite::Error) -> Self {
        Self::Storage
    }
}

impl From<std::io::Error> for Error {
    fn from(_: std::io::Error) -> Self {
        Self::Storage
    }
}

impl From<Error> for IpcError {
    fn from(error: Error) -> Self {
        let (code, message) = match error {
            Error::Invalid(message) => ("INVALID_EVENT", message),
            Error::NotFound => ("EVENT_NOT_FOUND", "This event no longer exists."),
            Error::Conflict => (
                "SYNC_CONFLICT",
                "This conflict changed. Review the latest versions.",
            ),
            Error::Busy => (
                "SYNC_BUSY",
                "Synchronization is active. Try resolving this conflict again.",
            ),
            Error::UnsupportedSchema => (
                "UNSUPPORTED_SCHEMA",
                "The event database was created by a newer version of Yellowey.",
            ),
            Error::Storage => ("STORAGE_FAILED", "Unable to access the event database."),
        };

        Self {
            code: code.to_owned(),
            message: message.to_owned(),
        }
    }
}
