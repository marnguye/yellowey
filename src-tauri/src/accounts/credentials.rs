use super::google::KEYCHAIN_SERVICE;

pub(crate) trait CredentialStore: Send + Sync {
    fn get(&self, subject: &str) -> Result<String, CredentialError>;
    fn save(&self, subject: &str, token: &str) -> Result<(), CredentialError>;
    fn remove(&self, subject: &str) -> Result<(), CredentialError>;
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub(crate) enum CredentialError {
    Missing,
    Unavailable,
}

pub(super) struct MacKeychain;

impl CredentialStore for MacKeychain {
    fn get(&self, subject: &str) -> Result<String, CredentialError> {
        security_framework::passwords::get_generic_password(KEYCHAIN_SERVICE, subject)
            .map_err(|error| {
                if error.code() == -25300 {
                    CredentialError::Missing
                } else {
                    CredentialError::Unavailable
                }
            })
            .and_then(|value| String::from_utf8(value).map_err(|_| CredentialError::Unavailable))
    }

    fn save(&self, subject: &str, token: &str) -> Result<(), CredentialError> {
        security_framework::passwords::set_generic_password(
            KEYCHAIN_SERVICE,
            subject,
            token.as_bytes(),
        )
        .map_err(|_| CredentialError::Unavailable)
    }

    fn remove(&self, subject: &str) -> Result<(), CredentialError> {
        match security_framework::passwords::delete_generic_password(KEYCHAIN_SERVICE, subject) {
            Ok(()) => Ok(()),
            Err(error) if error.code() == -25300 => Ok(()),
            Err(_) => Err(CredentialError::Unavailable),
        }
    }
}
