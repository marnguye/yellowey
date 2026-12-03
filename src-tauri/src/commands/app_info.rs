use serde::Serialize;

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub name: String,
    pub version: String,
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IpcError {
    pub code: String,
    pub message: String,
}

#[tauri::command]
pub fn get_app_info() -> Result<AppInfo, IpcError> {
    Ok(AppInfo {
        name: "Yellowey".to_owned(),
        version: env!("CARGO_PKG_VERSION").to_owned(),
    })
}

#[cfg(test)]
mod tests {
    use super::{AppInfo, IpcError, get_app_info};

    #[test]
    fn returns_application_name_and_package_version() {
        assert_eq!(
            get_app_info().unwrap(),
            AppInfo {
                name: "Yellowey".to_owned(),
                version: env!("CARGO_PKG_VERSION").to_owned(),
            }
        );
    }

    #[test]
    fn serializes_ipc_errors_as_structured_camel_case_data() {
        let error = IpcError {
            code: "APP_INFO_FAILED".to_owned(),
            message: "Unable to load application information".to_owned(),
        };

        assert_eq!(
            serde_json::to_value(error).unwrap(),
            serde_json::json!({
                "code": "APP_INFO_FAILED",
                "message": "Unable to load application information"
            })
        );
    }
}
