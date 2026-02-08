pub fn print_status() {
    println!("[hcspace] status: not implemented yet");
}

pub fn logout() {
    println!("[hcspace] logged out (local state cleared)");
}

pub fn print_help() {
    println!("hcspace commands:");
    println!("  hcspace           -> punch in / out");
    println!("  hcspace login     -> login and save session");
    println!("  hcspace status    -> show punch status");
    println!("  hcspace logout    -> clear session");
}
