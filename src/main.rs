// use std::env;

use std::process::Command;

mod cli;
mod orchestrator;
mod run;
mod credetials;
mod output;


fn main() {
    let command = cli::parse();
    orchestrator::execute(command);
}
