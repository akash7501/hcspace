use serde_json::Value;

pub fn print_verbose(action: &str, res: &Value) {
    if res.get("ok").and_then(|v| v.as_bool()) != Some(true) {
        print_error(res);
        return;
    }

    println!("✅ {}", title(action));

    if let Some(server) = res.get("server") {
        if let Some(body) = server.get("body") {
            print_body(body);
        }
    }
}

fn title(action: &str) -> String {
    match action {
        "login" => "Login successful".to_string(),
        "punch_in" => "Punch in successful".to_string(),
        "punch_out" => "Punch out successful".to_string(),
        _ => format!("{} successful", action),
    }
}

fn print_body(body: &Value) {
    if let Some(msg) = body.get("message").and_then(|v| v.as_str()) {
        println!("  📝 {}", msg);
    }

    if let Some(date) = body.get("date").and_then(|v| v.as_str()) {
        println!("  📅 Date : {}", date);
    }

    if let Some(time) = body.get("time").and_then(|v| v.as_str()) {
        println!("  ⏰ Time : {}", time);
    }

    if let Some(hours) = body.get("workedHours").and_then(|v| v.as_str()) {
        println!("  ⏳ Worked : {}", hours);
    }
}

fn print_error(res: &Value) {
    println!("❌ Action failed");

    if let Some(err) = res.get("error").and_then(|v| v.as_str()) {
        println!("  Error: {}", human_error(err));
    }
}

fn human_error(code: &str) -> &str {
    match code {
        "SESSION_EXPIRED" => "Session expired. Please login again.",
        "SESSION_NOT_FOUND" => "No active session found.",
        "NOT_LOGGED_IN" => "You are not logged in.",
        _ => code,
    }
}

pub fn is_auth_error(res: &serde_json::Value) -> bool {
    match res.get("error").and_then(|e| e.as_str()) {
        Some("SESSION_EXPIRED")
        | Some("SESSION_NOT_FOUND")
        | Some("NOT_LOGGED_IN") => true,
        _ => false,
    }
}
