pub mod commands;
mod database;
mod events;
#[cfg(target_os = "macos")]
mod menu;

use std::sync::Arc;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();

    #[cfg(target_os = "macos")]
    let builder = builder
        .plugin(
            tauri_plugin_updater::Builder::new()
                .target("darwin-universal")
                .build(),
        )
        .menu(menu::build)
        .on_menu_event(menu::handle_event);

    builder
        .setup(|app| {
            let path = app.path().app_data_dir()?.join("yellowey.sqlite3");
            app.manage(Arc::new(database::Database::new(path)));
            app.manage(Arc::new(std::sync::atomic::AtomicBool::new(false)));
            #[cfg(target_os = "ios")]
            fill_safe_areas(app)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::app_info::get_app_info,
            commands::app_info::restart_application,
            commands::app_info::acknowledge_native_quit,
            commands::app_info::quit_application,
            commands::repository::open_repository,
            events::commands::list_events,
            events::commands::create_event,
            events::commands::update_event,
            events::commands::delete_event
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(target_os = "ios")]
fn fill_safe_areas(app: &tauri::App) -> tauri::Result<()> {
    use objc2::{msg_send, rc::Retained, runtime::AnyObject};
    const NEVER: isize = 2;

    for webview in app.webview_windows().values() {
        webview.with_webview(|platform| unsafe {
            let view: &AnyObject = &*platform.inner().cast();
            let scroll_view: Retained<AnyObject> = msg_send![view, scrollView];
            let _: () = msg_send![&*scroll_view, setContentInsetAdjustmentBehavior: NEVER];
        })?;
    }

    Ok(())
}
