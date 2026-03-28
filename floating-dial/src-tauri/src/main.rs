#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]

use tauri::Manager;

// IPC Command, das vom TypeScript-Frontend aufgerufen wird
#[tauri::command]
fn handle_dial_selection(slot_index: u8, slot_name: String) {
    println!("Backend Event empfangen: Slot {} ({}) ist nun aktiv.", slot_index, slot_name);

    // Architektur-Stub: Hier wird später das Pattern Matching für die 18 Funktionen implementiert
    match slot_index {
        1 => {
            // Funktion 1
        },
        2 => {
            // Funktion 2
        },
        _ => {}
    }
}

fn main() {
    tauri::Builder::default()
        // Registrierung des Commands
        .invoke_handler(tauri::generate_handler![handle_dial_selection])
        .setup(|app| {
            // Entwickler-Konsole automatisch im Debug-Modus öffnen
            // FIX: Nutzung der neuen Tauri v2 Methode
            #[cfg(debug_assertions)]
            if let Some(window) = app.get_webview_window("main") {
                window.open_devtools();
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Fehler bei der Initialisierung der Tauri-Applikation");
}