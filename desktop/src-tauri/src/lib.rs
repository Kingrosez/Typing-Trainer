use std::path::PathBuf;
use std::sync::Arc;
use tauri::{Manager, State};
use tauri_plugin_log::RotationStrategy;

pub mod backend;
pub mod single_instance;

use backend::{
    BackendConnectionInfo, BackendManager, OutboxEnqueueRequest, OutboxEntry, OutboxListResult,
    OutboxStore,
};
use single_instance::SingleInstanceGuard;

pub const LOG_MAX_FILE_SIZE_BYTES: u128 = 2 * 1024 * 1024;
pub const LOG_RETENTION_FILES: usize = 5;

struct AppState {
    backend: Arc<BackendManager>,
    outbox: Result<Arc<OutboxStore>, String>,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let instance_guard = match SingleInstanceGuard::acquire_default() {
        Ok(guard) => guard,
        Err(err) => {
            eprintln!(
                "Single-instance guard unavailable ({}); continuing startup.",
                err
            );
            // Fall through safely only if mutex creation failed unexpectedly; secondary duplicates return true cleanly.
            SingleInstanceGuard::acquire_named(r"Local\TypingTrainer_Fallback_Mutex")
                .expect("fallback single-instance guard")
        }
    };

    if instance_guard.is_secondary_instance() {
        SingleInstanceGuard::focus_existing_window("Typing Trainer");
        return;
    }

    let outbox = OutboxStore::default_store().map(Arc::new);

    tauri::Builder::default()
        .plugin(
            tauri_plugin_log::Builder::default()
                .max_file_size(LOG_MAX_FILE_SIZE_BYTES)
                .rotation_strategy(RotationStrategy::KeepSome(LOG_RETENTION_FILES))
                .build(),
        )
        .manage(AppState {
            backend: Arc::new(BackendManager::new()),
            outbox,
        })
        .invoke_handler(tauri::generate_handler![
            get_app_data_dir,
            get_backend_connection,
            start_backend,
            outbox_enqueue,
            outbox_list,
            outbox_ack
        ])
        .setup(|app| {
            let state = app.state::<AppState>();
            let _backend_manager = &state.backend;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::Destroyed = event
                && window.label() == "main"
            {
                let state = window.state::<AppState>();
                state.backend.shutdown();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while building tauri application");

    drop(instance_guard);
}

#[tauri::command]
fn get_app_data_dir() -> Result<PathBuf, String> {
    backend::manager::canonical_app_data_dir()
}

#[tauri::command]
async fn start_backend(state: State<'_, AppState>) -> Result<BackendConnectionInfo, String> {
    let backend = Arc::clone(&state.backend);
    tauri::async_runtime::spawn_blocking(move || backend.start())
        .await
        .map_err(|err| format!("Backend startup task failed: {}", err))?
}

#[tauri::command]
fn get_backend_connection(state: State<'_, AppState>) -> Result<BackendConnectionInfo, String> {
    state.backend.get_connection()
}

#[tauri::command]
fn outbox_enqueue(
    state: State<'_, AppState>,
    request: OutboxEnqueueRequest,
) -> Result<OutboxEntry, String> {
    let store = state.outbox.as_ref().map_err(Clone::clone)?;
    store.enqueue(request)
}

#[tauri::command]
fn outbox_list(state: State<'_, AppState>) -> Result<OutboxListResult, String> {
    let store = state.outbox.as_ref().map_err(Clone::clone)?;
    store.list()
}

#[tauri::command]
fn outbox_ack(state: State<'_, AppState>, entry_id: String) -> Result<bool, String> {
    let store = state.outbox.as_ref().map_err(Clone::clone)?;
    store.ack(&entry_id)
}
