pub mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|_app| {
            #[cfg(target_os = "ios")]
            fill_safe_areas(_app)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![commands::app_info::get_app_info])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(target_os = "ios")]
fn fill_safe_areas(app: &tauri::App) -> tauri::Result<()> {
    use objc2::{msg_send, rc::Retained, runtime::AnyObject};
    use tauri::Manager;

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
