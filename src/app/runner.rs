use std::process::Command;
// use crate::store::state;
use serde_json::Value;


// pub async fn run() {
//     let today = Local::now().format("%Y-%m-%d").to_string();

//     // 👉 If state exists and date matches → punch OUT
//     if let Some(s) = state::load() {
//         // if s.date == today {
//         //     println!("[hcspace] already punched in → punching out");

//         //     let res = run_playwright("out");

//         //     // ✅ validate punch-out success safely
//         //     if res.get("ok").and_then(|v| v.as_bool()) != Some(true) {
//         //         panic!("[hcspace] punch-out failed: {}", res);
//         //     }

//         //     state::clear();
//         //     println!("[hcspace] punched out successfully");
//         //     return;
//         // }
//     }

//     // 👉 Otherwise → punch IN
//     println!("[hcspace] not punched in → punching in");

//     let res = run_playwright("in");

//     // ✅ validate punch-in success safely
//     if res.get("ok").and_then(|v| v.as_bool()) != Some(true) {
//         panic!("[hcspace] punch-in failed: {}", res);
//     }

//     // ✅ extract entry id ONLY after success
//     let entry_id = res
//         .get("body")
//         .and_then(|b| b.get("entry"))
//         .and_then(|e| e.get("id"))
//         .and_then(|id| id.as_str())
//         .expect("missing body.entry.id in punch-in response")
//         .to_string();

//     // ✅ save state ONLY after confirmed backend success
//     state::save(&state::PunchState {
//         date: today,
//         punched_at: Local::now().to_rfc3339(),
//         entry_id,
//     });

//     println!("[hcspace] punched in successfully");
// }

// pub async fn run(mode: &str) {
//     let res = run_playwright(mode);

//     if res.get("ok").and_then(|v| v.as_bool()) != Some(true) {
//         panic!("[hcspace] {} failed: {}", mode, res);
//     }

//     println!("[hcspace] {} successful", mode);
// }


// pub fn run_playwright(mode: &str) -> Value {
//     let output = Command::new("node")
//         .arg("playwright/punch.js")
//         .arg(mode)
//         .output()
//         .expect("failed to run playwright");

//     let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
//     let stderr = String::from_utf8_lossy(&output.stderr);

//     if !stderr.trim().is_empty() {
//         eprintln!("--- playwright stderr ---");
//         eprintln!("{}", stderr);
//     }

//     // ❗ Playwright already prints structured JSON explaining failure
//    if !output.status.success() {
//     eprintln!("--- Playwright failure payload ---");
//     eprintln!("{}", stdout);
//     panic!("Playwright failed (exit code {})", output.status);
// }


//     serde_json::from_str(&stdout)
//         .expect("invalid JSON from punch.js (stdout)")
// }




pub async fn run(mode: &str) {
    let res = run_playwright(mode);

    if res.get("ok").and_then(|v| v.as_bool()) != Some(true) {
        panic!("[hcspace] {} failed: {}", mode, res);
    }

    println!("[hcspace] {} successful", mode);
}

pub fn run_playwright(mode: &str) -> Value {
    let output = Command::new("node")
        .arg("playwright/punch.js")
        .arg(mode)
        .output()
        .expect("failed to run playwright");

    let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
    let stderr = String::from_utf8_lossy(&output.stderr);

    if !stderr.trim().is_empty() {
        eprintln!("--- playwright stderr ---");
        eprintln!("{}", stderr);
    }

    if !output.status.success() {
        eprintln!("--- Playwright failure payload ---");
        eprintln!("{}", stdout);
        panic!("Playwright failed");
    }

    serde_json::from_str(&stdout)
        .expect("invalid JSON from punch.js")
}
