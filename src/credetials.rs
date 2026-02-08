use std::fs;
use std::io::{self, Write};

pub fn ensure_credentials() {
    if fs::metadata("credentials.json").is_ok() {
        return;
    }

    println!("First-time setup: enter credentials");

    print!("Email: ");
    io::stdout().flush().unwrap();
    let mut email = String::new();
    io::stdin().read_line(&mut email).unwrap();

    print!("Password: ");
    io::stdout().flush().unwrap();
    let password = rpassword::read_password().unwrap();

    let json = serde_json::json!({
        "email": email.trim(),
        "password": password
    });

    fs::write("credentials.json", json.to_string()).unwrap();
}
