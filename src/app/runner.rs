use std::process::Command;
use serde_json::Value;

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
