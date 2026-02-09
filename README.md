# HC CLI Automation Tool

A **production-grade CLI tool built with Rust and Playwright** to automate **punch-in / punch-out** workflows through real web UI interaction. Designed to work reliably with **UI-restricted systems** that enforce **CSRF, origin checks, and browser-only security**.

---

## 🚀 Features

* Rust-based **CLI orchestration** (`hc`, `hc in`, `hc out`)
* Secure automation using **real browser context** (Playwright)
* **Session reuse** to avoid repeated logins
* **CSRF- and origin-safe** execution (no direct API hacks)
* Controlled **geolocation injection** for punch-in
* Automatic **retry & session recovery**
* Supports **scheduled execution** (Windows Task Scheduler / cron)

---

## 🧠 How It Works (High Level)

```
Rust CLI (hc)
  ├─ Parses commands (login / in / out)
  ├─ Handles retries & session recovery
  ├─ Invokes Playwright scripts
  ↓
Playwright (Browser)
  ├─ Logs in via real UI
  ├─ Maintains browser session & CSRF context
  ├─ Injects controlled geolocation
  └─ Triggers Punch In / Punch Out actions
```

This approach ensures backend trust by **respecting the UI security model** instead of bypassing it.

---

## 📁 Project Structure

```
hcspace_2/
├─ src/                    # Rust source code
├─ playwright/             # Playwright automation scripts
│  ├─ package.json
│  ├─ package-lock.json
│  ├─ login.js
│  ├─ punch_in.js
│  ├─ punch_out.js
│  └─ backdate_entry.js
├─ Cargo.toml
├─ Cargo.lock
├─ .gitignore
└─ README.md
```

---

## 🛠️ Prerequisites

Make sure these are installed on your system:

🔹 Install Rust

Windows / macOS / Linux (recommended via rustup):

  ```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

After installation, restart the terminal and verify:

  ```bash
rustc --version
```

🔹 Install Node.js (required for Playwright)

Download and install Node.js v18+ from:

👉 https://nodejs.org/

Verify installation:
```bash
node --version
npm --version
```
```bash
🔹 Install Playwright system dependencies
```

These will be installed automatically in setup, but listed here for clarity.

Make sure these are installed on your system:

* **Rust** (stable)

  ```bash
  rustc --version
  ```
* **Node.js** (v18+ recommended)

  ```bash
  node --version
  ```
* **npm**

  ```bash
  npm --version
  ```

---

## ⚙️ Setup Instructions

### 1️⃣ Clone the repository

```bash
git clone https://github.com/<your-username>/<repo-name>.git
cd hcspace_2
```

---

### 2️⃣ Install Playwright dependencies

```bash
cd playwright
npm install
npx playwright install
cd ..
```

---

### 3️⃣ Build the Rust CLI

```bash
cargo build --release
```

The binary will be created at:

```
target/release/hc.exe
```

---

### 4️⃣ (Optional) Install CLI globally (Windows)

Copy the binary and Playwright scripts to a tools directory:

```powershell
mkdir C:\tools\hc
Copy-Item target\release\hc.exe C:\tools\hc\hc.exe -Force
Copy-Item playwright C:\tools\hc\playwright -Recurse -Force
```

### Option 1: Use Environment Variables (Preferred)

Set your credentials once in the system environment.

Windows (PowerShell):
``` bash
setx HC_EMAIL "your-email@example.com"
setx HC_PASSWORD "your-password"
```

Restart the terminal after running setx.

Add `C:\tools\hc` to your **PATH**.

Restart terminal and verify:

```bash
hc
```

---

## ▶️ Usage

### Login

```bash
hc
# or
hc login
```

Logs in via UI and saves session securely.

---

### Punch In

```bash
hc in
```

* Reuses existing session
* Injects controlled geolocation
* Triggers real UI punch-in

---

### Punch Out

```bash
hc out "Worked on backend tasks"
```

* Sends note
* Executes punch-out via UI
* Handles session expiry automatically

---

## ⏰ Scheduling (Example)

### Windows Task Scheduler

* Schedule:

  * **Punch In** → 10:00 AM (Mon–Fri): `hc in`
  * **Punch Out** → 7:00 PM (Mon–Fri): `hc out "Auto punch out"`

For command-line creation of scheduled tasks (run as Administrator):

```powershell
schtasks /create /sc weekly /d MON,TUE,WED,THU,FRI /st 10:00 /tn "HC Punch In" /tr "C:\tools\hc\hc.exe in" /rl highest

schtasks /create /sc weekly /d MON,TUE,WED,THU,FRI /st 19:00 /tn "HC Punch Out" /tr "C:\tools\hc\hc.exe out Auto punch-out" /rl highest
```

---

## 🔐 Security Notes

* **No credentials or sessions are committed**
* Runtime files like `session.json` and `credentials.json` are ignored
* No direct API calls or CSRF bypassing
* All actions occur within a trusted browser context

---

## 📌 Why This Approach

* Direct API calls fail due to CSRF & origin enforcement
* Browser context is mandatory for backend trust
* Playwright provides reliability without fragile reverse-engineering
* Rust ensures strong orchestration, safety, and performance

---

## 📄 License

For educational and personal automation use.

---

If you want, I can:

* tailor this README for **public GitHub visibility**
* add **architecture diagrams**
* simplify it for **recruiter-facing projects**
* add **cron examples for Linux / AWS**

Just tell me 👊
