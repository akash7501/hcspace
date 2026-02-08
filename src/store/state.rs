use serde::{Deserialize, Serialize};
use std::fs;


const STATE_FILE: &str = "hcspace_state.json";

#[derive(Debug, Serialize, Deserialize)]
pub struct PunchState {
    pub date: String,
    pub punched_at: String,
    pub entry_id: String,   
}

pub fn load() -> Option<PunchState> {
    fs::read_to_string(STATE_FILE)
        .ok()
        .and_then(|d| serde_json::from_str(&d).ok())
}

pub fn save(_state: &PunchState) {
    // let json = serde_json::to_string_pretty(state).unwrap();
    // fs::write(STATE_FILE, json).unwrap();
}

pub fn clear() {
    let _ = fs::remove_file(STATE_FILE);
}
