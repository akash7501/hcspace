

pub mod app;
pub mod store;
pub mod cli;
pub mod credetials;
pub mod orchestrator;
pub mod run;
pub mod output;


// pub async fn run() {
//     app::runner::run().await;
// }
pub enum Command {
    Login,
    PunchIn,
    PunchOut { note: String },
}

pub fn parse() -> Command {
    let args: Vec<String> = std::env::args().collect();

    match args.get(1).map(String::as_str) {
        Some("in") => Command::PunchIn,
        Some("out") => {
            let note = args.iter().skip(2).cloned().collect::<Vec<_>>().join(" ");
            Command::PunchOut { note }
        }
        Some("login") | None => Command::Login,
        _ => {
            eprintln!("Usage: hc | hc in | hc out \"note\"");
            std::process::exit(1);
        }
    }
}
