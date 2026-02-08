use std::process::Command;
use serde_json::Value;
use std::env;
use std::path::PathBuf;

/// Get the directory where hc.exe lives
fn scripts_dir() -> PathBuf {
    let exe_path = env::current_exe()
        .expect("Failed to get current exe path");
    exe_path
        .parent()
        .expect("Failed to get exe directory")
        .join("playwright")
}

pub fn run_node_script(script: &str, args: &[&str]) -> Result<Value, String> {
    let script_path = scripts_dir().join(script);

    let output = Command::new("node")
        .arg(&script_path)
        .args(args)
        .output()
        .map_err(|e| format!("Failed to run node: {}", e))?;

    let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();

    // Node exited with failure
    if !output.status.success() {
        if !stdout.is_empty() {
            return Err(stdout); // structured JSON error
        }

        return Err(format!(
            "Node script failed: {}",
            if stderr.is_empty() { "unknown error" } else { &stderr }
        ));
    }

    if stdout.is_empty() {
        return Err("Node returned empty output".to_string());
    }

    serde_json::from_str::<Value>(&stdout)
        .map_err(|e| format!("Invalid JSON from node: {}\n{}", e, stdout))
}
