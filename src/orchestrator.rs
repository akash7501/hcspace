use crate::cli::Command;
use crate::run::run_node_script;
use crate::output::print_verbose;
use serde_json::Value;

/// Detect auth/session related errors coming from Node scripts
fn is_auth_error(v: &Value) -> bool {
    matches!(
        v.get("error").and_then(|e| e.as_str()),
        Some("SESSION_EXPIRED")
            | Some("SESSION_NOT_FOUND")
            | Some("NOT_LOGGED_IN")
    )
}

/// Run a Node script and retry once if session is invalid
fn run_with_retry(script: &str, args: &[&str]) -> Option<Value> {
    match run_node_script(script, args) {
        Ok(v) => Some(v),

        Err(err) => {
            if let Ok(v) = serde_json::from_str::<Value>(&err) {
                if !is_auth_error(&v) {
                    eprintln!("❌ {}", err);
                    return None;
                }
            } else {
                eprintln!("❌ {}", err);
                return None;
            }

            println!("🔄 Session expired → logging in");

            if let Err(e) = run_node_script("login.js", &[]) {
                eprintln!("❌ Login failed");
                eprintln!("{}", e);
                return None;
            }

            match run_node_script(script, args) {
                Ok(v) => Some(v),
                Err(e) => {
                    eprintln!("❌ {}", e);
                    None
                }
            }
        }
    }
}

pub fn execute(cmd: Command) {
    match cmd {
        Command::Login => {
            match run_node_script("login.js", &[]) {
                Ok(res) => print_verbose("login", &res),
                Err(e) => {
                    eprintln!("❌ Login failed");
                    eprintln!("{}", e);
                }
            }
        }

        Command::PunchIn => {
            if let Some(res) = run_with_retry("punch_in.js", &[]) {
                print_verbose("punch_in", &res);
            }
        }

        Command::PunchOut { note } => {
            let args: Vec<&str> = std::iter::once(note.as_str())
                .filter(|s| !s.is_empty())
                .collect();

            if let Some(res) = run_with_retry("punch_out.js", &args) {
                print_verbose("punch_out", &res);
            }
        }
    }
}
