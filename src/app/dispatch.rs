// use crate::app::runner::{run, run_playwright};
// use crate::app::utils::{logout, print_help, print_status};
// use crate::store::state;

// pub enum Command {
//     Login,
//     Punch,
//     PunchOut,
//     Status,
//     Logout,
//     Help,
// }

// fn parse_command(cmd: Option<String>) -> Command {
//     match cmd.as_deref() {
//         Some("login") => Command::Login,
//         Some("status") => Command::Status,
//         Some("out") | Some("punchout") => Command::PunchOut,
//         Some("logout") => Command::Logout,
//         Some("help") | Some("--help") | Some("-h") => Command::Help,
//         _ => Command::Punch,
//     }
// }

// pub async fn dispatch(command: Option<String>) {
//     match parse_command(command) {
//         Command::Login => {
//             let res = run_playwright("login");

//             if res.get("ok").and_then(|v| v.as_bool()) != Some(true) {
//                 panic!("[hcspace] login failed: {}", res);
//             }

//             println!("[hcspace] login successful");

//             if let Some(msg) = res.get("message").and_then(|v| v.as_str()) {
//                 println!("→ {}", msg);
//             }

//             if let Some(url) = res.get("dashboard").and_then(|v| v.as_str()) {
//                 println!("→ dashboard: {}", url);
//             }
//         }

//         Command::Punch => {
//             run().await;
//         }

//         Command::PunchOut => {
//             println!("[hcspace] manual punch-out");

//             let res = run_playwright("out");

//             if res.get("ok").and_then(|v| v.as_bool()) != Some(true) {
//                 panic!("[hcspace] punch-out failed: {}", res);
//             }

//             // ✅ clear local state ONLY after confirmed success
//             state::clear();

//             println!("[hcspace] punched out successfully");
//         }

//         Command::Status => {
//             print_status();
//         }

//         Command::Logout => {
//             logout();
//         }

//         Command::Help => {
//             print_help();
//         }
//     }
// }


use crate::app::runner::{run, run_playwright};
use crate::app::utils::{logout, print_help, print_status};

pub enum Command {
    Login,
    PunchIn,
    PunchOut,
    Status,
    Logout,
    Help,
}

fn parse_command(cmd: Option<String>) -> Command {
    match cmd.as_deref() {
        Some("login") => Command::Login,
        Some("in") | Some("punchin") => Command::PunchIn,
        Some("out") | Some("punchout") => Command::PunchOut,
        Some("status") => Command::Status,
        Some("logout") => Command::Logout,
        Some("help") | Some("--help") | Some("-h") => Command::Help,
        _ => Command::PunchIn, // default
    }
}

pub async fn dispatch(command: Option<String>) {
    match parse_command(command) {
        Command::Login => {
            let res = run_playwright("login");
            if res.get("ok").and_then(|v| v.as_bool()) != Some(true) {
                panic!("[hcspace] login failed: {}", res);
            }
            println!("[hcspace] login successful");
        }

        Command::PunchIn => {
            run("in").await;
        }

        Command::PunchOut => {
            run("out").await;
        }

        Command::Status => {
            print_status();
        }

        Command::Logout => {
            logout();
        }

        Command::Help => {
            print_help();
        }
    }
}
