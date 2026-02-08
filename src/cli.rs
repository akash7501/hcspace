pub enum Command {
    Login,
    PunchIn,
    PunchOut { note: String },
}

pub fn parse() -> Command {
    let mut args = std::env::args().skip(1);

    match args.next().as_deref() {
        None => Command::Login,

        Some("login") => Command::Login,

        Some("in") => Command::PunchIn,

        Some("out") => {
            let note = args.collect::<Vec<_>>().join(" ");
            Command::PunchOut { note }
        }

        _ => {
            eprintln!("Usage:");
            eprintln!("  hc");
            eprintln!("  hc login");
            eprintln!("  hc in");
            eprintln!("  hc out \"note\"");
            std::process::exit(1);
        }
    }
}
