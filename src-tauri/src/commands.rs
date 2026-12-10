use ff7_lib::ff7;
#[cfg(windows)]
use ff7_lib::ff7::addresses::FF7Addresses;
use ff7_lib::ff7::types::Scene;
#[cfg(windows)]
use ff7_lib::utils::process;
use tauri::ipc::Invoke;
use crate::updater::{check_updates, perform_update, UpdateInfo};

#[cfg(windows)]
#[tauri::command]
pub fn update_mes_data(data: Vec<u8>, language: String) -> Result<(), String> {
    use std::ffi::c_void;

    if data.len() != 0x1000 {
        return Err("Invalid world message buffer size".to_string());
    }

    #[link(name = "kernel32")]
    extern "system" {
        fn QueryFullProcessImageNameW(process: *mut c_void, flags: u32, name: *mut u16, size: *mut u32) -> i32;
        fn WriteProcessMemory(process: *mut c_void, address: *mut c_void, buffer: *const c_void, size: usize, written: *mut usize) -> i32;
    }

    let handle = process::get_process_handle().ok_or_else(|| "FF7 is not running".to_string())?.0.cast::<c_void>();
    let mut name = vec![0u16; 32768];
    let mut length = name.len() as u32;
    if unsafe { QueryFullProcessImageNameW(handle, 0, name.as_mut_ptr(), &mut length) } == 0 {
        return Err(format!("Failed to identify the running game: {}", std::io::Error::last_os_error()));
    }
    let path = String::from_utf16(&name[..length as usize]).map_err(|e| e.to_string())?;
    let executable = std::path::Path::new(&path).file_name()
        .and_then(|name| name.to_str()).ok_or_else(|| "Invalid game executable path".to_string())?;
    let matches_language = match language.as_str() {
        "en" => executable.eq_ignore_ascii_case("ff7_en.exe") || executable.eq_ignore_ascii_case("ff7.exe"),
        "ja" => executable.eq_ignore_ascii_case("ff7_ja.exe"),
        _ => false,
    };
    if !matches_language {
        return Err("The running game's language does not match the selected files".to_string());
    }
    let mut written = 0;
    let address = FF7Addresses::new().world_mes_data as usize as *mut c_void;
    if unsafe { WriteProcessMemory(handle, address, data.as_ptr().cast(), data.len(), &mut written) } == 0 || written != data.len() {
        return Err(format!("Failed to sync messages: {}", std::io::Error::last_os_error()));
    }
    Ok(())
}

#[cfg(not(windows))]
#[tauri::command]
pub fn update_mes_data(data: Vec<u8>, language: String) -> Result<(), String> {
    let _ = (data, language);
    Err("Live game integration is only supported on Windows".to_string())
}

#[tauri::command]
pub fn is_live_game_supported() -> bool {
    cfg!(windows)
}

#[tauri::command]
pub fn is_ff7_running() -> bool {
    #[cfg(windows)]
    { process::is_ff7_running() }
    #[cfg(not(windows))]
    { false }
}

#[tauri::command]
pub fn read_ff7_data() -> Result<ff7::FF7Data, String> {
    #[cfg(windows)]
    { ff7::read_data() }
    #[cfg(not(windows))]
    { Err("Live game integration is only supported on Windows".to_string()) }
}

#[tauri::command]
pub async fn check_for_updates(app: tauri::AppHandle) -> Result<Option<UpdateInfo>, String> {
    check_updates(app).await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn execute_update(app: tauri::AppHandle) -> Result<(), String> {
    perform_update(app).await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn read_battle_scenes(game_directory: String, language: String) -> Result<Vec<Scene>, String> {
    let directory = match language.as_str() {
        "en" => "lang-en",
        "ja" => "lang-ja",
        _ => return Err("Unsupported game language".to_string()),
    };
    ff7::data::battle::read_scene_bin_from_path(&std::path::Path::new(&game_directory).join("data").join(directory).join("battle").join("scene.bin"))
}

#[derive(serde::Serialize)]
pub struct JapaneseSceneNames {
    enemies: Vec<Vec<u8>>,
    attacks: Vec<(u16, Vec<u8>)>,
}

#[tauri::command]
pub async fn read_japanese_scene_names(game_directory: String) -> Result<Vec<JapaneseSceneNames>, String> {
    let path = std::path::Path::new(&game_directory).join("data").join("lang-ja").join("battle").join("scene.bin");
    let data = std::fs::read(path).map_err(|error| format!("Failed to read Japanese battle scenes: {error}"))?;
    parse_japanese_scene_names(&data)
}

fn parse_japanese_scene_names(data: &[u8]) -> Result<Vec<JapaneseSceneNames>, String> {
    use std::io::Read;

    let mut names = Vec::new();
    for block in data.chunks(0x2000) {
        if block.len() < 64 { return Err("Truncated battle scene block".to_string()); }
        let mut offsets = Vec::new();
        for entry in block[..64].chunks_exact(4) {
            let offset = u32::from_le_bytes([entry[0], entry[1], entry[2], entry[3]]);
            if offset == u32::MAX { break; }
            offsets.push(offset as usize * 4);
        }
        for (index, &start) in offsets.iter().enumerate() {
            let end = offsets.get(index + 1).copied().unwrap_or(block.len());
            if start < 64 || start >= end || end > block.len() {
                return Err("Invalid battle scene offset".to_string());
            }
            let mut scene = Vec::new();
            flate2::read::GzDecoder::new(&block[start..end]).read_to_end(&mut scene)
                .map_err(|error| format!("Failed to decompress Japanese battle scene: {error}"))?;
            const ENEMY_NAMES: usize = 0x298;
            const ATTACK_IDS: usize = 0x840;
            const ATTACK_NAMES: usize = 0x880;
            if scene.len() < ATTACK_NAMES + 32 * 32 {
                return Err("Truncated Japanese battle scene".to_string());
            }
            let enemies = (0..3).map(|i| scene[ENEMY_NAMES + i * 184..ENEMY_NAMES + i * 184 + 32].to_vec()).collect();
            let attacks = (0..32).filter_map(|i| {
                let offset = ATTACK_IDS + i * 2;
                let id = u16::from_le_bytes([scene[offset], scene[offset + 1]]);
                (id != u16::MAX).then(|| (id, scene[ATTACK_NAMES + i * 32..ATTACK_NAMES + (i + 1) * 32].to_vec()))
            }).collect();
            names.push(JapaneseSceneNames { enemies, attacks });
        }
    }
    Ok(names)
}

#[cfg(test)]
mod japanese_scene_tests {
    use super::*;
    use std::io::Write;

    #[test]
    fn reads_names_from_compressed_scenes() {
        let mut scene = vec![0xff; 0x880 + 32 * 32];
        scene[0x298..0x29b].copy_from_slice(&[0x7e, 0x9c, 0xff]);
        scene[0x840..0x842].copy_from_slice(&42u16.to_le_bytes());
        scene[0x880..0x883].copy_from_slice(&[0xfa, 0, 0xff]);
        let mut encoder = flate2::write::GzEncoder::new(Vec::new(), flate2::Compression::default());
        encoder.write_all(&scene).unwrap();
        let compressed = encoder.finish().unwrap();
        let mut block = vec![0xff; 0x2000];
        block[..4].copy_from_slice(&16u32.to_le_bytes());
        block[64..64 + compressed.len()].copy_from_slice(&compressed);
        let names = parse_japanese_scene_names(&block).unwrap();
        assert_eq!(names.len(), 1);
        assert_eq!(&names[0].enemies[0][..3], &[0x7e, 0x9c, 0xff]);
        assert_eq!(names[0].attacks[0].0, 42);
        assert_eq!(&names[0].attacks[0].1[..3], &[0xfa, 0, 0xff]);
    }

    #[test]
    fn rejects_invalid_scene_offsets() {
        let mut block = vec![0xff; 0x2000];
        block[..4].copy_from_slice(&1u32.to_le_bytes());
        assert!(parse_japanese_scene_names(&block).is_err());
    }
}

pub fn generate_handler() -> impl Fn(Invoke<tauri::Wry>) -> bool + Send + Sync {
    tauri::generate_handler![
        update_mes_data,
        is_live_game_supported,
        is_ff7_running,
        read_ff7_data,
        check_for_updates,
        execute_update,
        read_battle_scenes,
        read_japanese_scene_names,
    ]
}

#[cfg(all(test, not(windows)))]
mod tests {
    use super::*;

    #[test]
    fn non_windows_live_game_commands_report_unsupported() {
        assert!(!is_live_game_supported());
        assert!(!is_ff7_running());
        assert!(matches!(read_ff7_data(), Err(message) if message.contains("only supported on Windows")));
        assert!(matches!(update_mes_data(Vec::new(), "en".to_string()), Err(message) if message.contains("only supported on Windows")));
    }
}
