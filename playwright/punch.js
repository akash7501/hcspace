// // playwright/punch.js
// // ESM: ensure package.json has "type": "module"

// import fs from "fs";
// import readline from "readline";
// import { chromium } from "playwright";

// const STORAGE_PATH = "playwright/storage.json";

// // allow override via env for manual coords
// const GEO = {
//   latitude: parseFloat(process.env.HC_LATITUDE) || 18.550738652334037,
//   longitude: parseFloat(process.env.HC_LONGITUDE) || 73.79427776773105,
// };

// const LOGIN_URL = "https://atlas.humancloud.dev/login";
// const DASHBOARD_URL = "https://atlas.humancloud.dev/dashboard";
// const API_BASE = "https://atlasapi.humancloud.dev/api/v1";
// const TIMESHEETS_PATH_FRAGMENT = "/timesheets"; // used to detect network responses

// function resultOut(obj) {
//   // single machine-readable JSON to stdout (Rust will parse this)
//   process.stdout.write(JSON.stringify(obj));
// }

// function debug(...args) {
//   // human-friendly debug to stderr only
//   console.error("[debug]", ...args);
// }

// async function promptEnter(msg = "Press ENTER to continue") {
//   debug(msg);
//   const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
//   return new Promise((res) => rl.question("", () => { rl.close(); res(); }));
// }

// /* ---------------- LOGIN ---------------- */

// async function doLogin(context, page) {
//   const EMAIL = process.env.HCSPACE_EMAIL;
//   const PASSWORD = process.env.HCSPACE_PASSWORD;

//   if (!EMAIL || !PASSWORD) {
//     return { ok: false, reason: "MISSING_CREDENTIALS", message: "Set HCSPACE_EMAIL and HCSPACE_PASSWORD in env" };
//   }

//   debug("navigating to login page");
//   await page.goto(LOGIN_URL, { waitUntil: "networkidle" });

//   // best-effort fills
//   try { await page.fill('input[type="email"]', EMAIL); } catch {}
//   try { await page.fill('input[name="email"]', EMAIL); } catch {}
//   try { await page.fill('input[type="password"]', PASSWORD); } catch {}
//   try { await page.fill('input[name="password"]', PASSWORD); } catch {}

//   // try click submit (multiple fallbacks)
//   const clickSelectors = ['button[type="submit"]', 'button:has-text("Sign in")', 'button:has-text("Login")'];
//   for (const sel of clickSelectors) {
//     try {
//       const el = await page.$(sel);
//       if (el) {
//         await Promise.all([page.waitForNavigation({ waitUntil: "networkidle", timeout: 15000 }).catch(()=>{}), el.click().catch(()=>{})]);
//         break;
//       }
//     } catch (e) { /* ignore */ }
//   }

//   // verify login
//   const urlNow = page.url();
//   if (!/\/dashboard/i.test(urlNow)) {
//     // attempt a soft check for presence of user menu
//     const maybeLogged = await page.$('nav [data-testid="profile"], [data-test="profile"], header .profile') !== null;
//     if (!maybeLogged) {
//       return { ok: false, reason: "LOGIN_FAILED", message: "Login did not reach dashboard" };
//     }
//   }

//   // save storage state (cookies + localStorage)
//   try {
//     await context.storageState({ path: STORAGE_PATH });
//     debug("storage saved to", STORAGE_PATH);
//   } catch (e) {
//     debug("failed saving storage:", String(e));
//   }

//   return { ok: true, message: "LOGIN_SUCCESS", dashboard: page.url() };
// }

// /* ---------------- MANUAL SAVE SESSION (headed) ---------------- */

// async function doManualSave(context, page) {
//   // open login page in visible browser and let user login manually, then press ENTER
//   debug("manual save mode — open headed browser and login manually");
//   await page.goto(LOGIN_URL, { waitUntil: "networkidle" });
//   console.error("Please login in the opened browser, then press ENTER in this terminal to save session.");
//   await promptEnter();
//   try {
//     await context.storageState({ path: STORAGE_PATH });
//     debug("storage saved to", STORAGE_PATH);
//     return { ok: true, message: "SAVED", path: STORAGE_PATH };
//   } catch (e) {
//     return { ok: false, reason: "SAVE_FAILED", message: String(e) };
//   }
// }

// /* ---------------- UI-based punch (avoids CSRF issues) ---------------- */

// async function uiPunch(page, mode) {
//   debug("navigating to dashboard for UI-driven punch");
//   await page.goto(DASHBOARD_URL, { waitUntil: "networkidle" });

//   // ensure geolocation permission is available via context geolocation setting
//   // Try UI click flow — use robust selectors and waitForResponse
//   try {
//     if (mode === "in") {
//       const promise = page.waitForResponse(r => r.url().includes(TIMESHEETS_PATH_FRAGMENT) && r.status() === 201, { timeout: 15000 }).catch(()=>null);
//       // click punch in
//       try {
//         const btn = await page.getByRole("button", { name: /punch in/i });
//         await btn.click();
//       } catch {
//         const btn = await page.$('button:has-text("Punch in"), button:has-text("punch in")');
//         if (btn) await btn.click();
//       }
//       const resp = await promise;
//       if (!resp) return { ok: false, reason: "NO_RESPONSE", message: "No timesheet 201 response observed" };
//       let body;
//       try { body = await resp.json(); } catch { body = await resp.text(); }
//       return { ok: true, status: resp.status(), body, usedLocation: { latitude: GEO.latitude, longitude: GEO.longitude } };
//     } else {
//       // punch out path: possibly need a note field
//       // fill note if exists
//       try {
//         const tb = await page.getByRole("textbox");
//         if (tb) await tb.fill("Worked on tasks");
//       } catch {
//         // fallback to common selectors
//         try { const el = await page.$('textarea'); if (el) await el.fill("Worked on tasks"); } catch {}
//       }

//       const promise = page.waitForResponse(r => r.url().includes(TIMESHEETS_PATH_FRAGMENT) && r.status() === 201, { timeout: 15000 }).catch(()=>null);

//       try {
//         const btn = await page.getByRole("button", { name: /punch out/i });
//         await btn.click();
//       } catch {
//         const btn = await page.$('button:has-text("Punch out"), button:has-text("punch out")');
//         if (btn) await btn.click();
//       }

//       const resp = await promise;
//       if (!resp) return { ok: false, reason: "NO_RESPONSE", message: "No timesheet 201 response observed" };
//       let body;
//       try { body = await resp.json(); } catch { body = await resp.text(); }
//       return { ok: true, status: resp.status(), body, usedLocation: { latitude: GEO.latitude, longitude: GEO.longitude } };
//     }
//   } catch (e) {
//     return { ok: false, reason: "UI_FLOW_ERROR", message: String(e) };
//   }
// }

// /* ---------------- MAIN ---------------- */

// (async () => {
//   const rawMode = (process.argv[2] || "").toLowerCase();
//   const allowed = ["login", "save", "in", "out"];
//   const mode = allowed.includes(rawMode) ? rawMode : null;

//   if (!mode) {
//     resultOut({ ok: false, reason: "INVALID_MODE", message: "use: login | save | in | out" });
//     process.exit(1);
//   }

//   // launch browser (headless false only for manual save)
//   const headless = mode === "save" ? false : true;
//   const browser = await chromium.launch({ headless });

//   const context = await browser.newContext({
//     geolocation: { latitude: GEO.latitude, longitude: GEO.longitude },
//     permissions: ["geolocation"],
//     storageState: fs.existsSync(STORAGE_PATH) ? STORAGE_PATH : undefined,
//   });

//   const page = await context.newPage();

//   try {
//     if (mode === "save") {
//       const res = await doManualSave(context, page);
//       resultOut(res);
//       await browser.close();
//       process.exit(res.ok ? 0 : 1);
//     }

//     if (mode === "login") {
//       const res = await doLogin(context, page);
//       resultOut(res);
//       await browser.close();
//       process.exit(res.ok ? 0 : 1);
//     }

//     // mode is in/out: try UI punch
//     let res = await uiPunch(page, mode);
//     if (res.ok) {
//       resultOut({ ok: true, mode, status: res.status, body: res.body, locationUsed: res.usedLocation });
//       await browser.close();
//       process.exit(0);
//     }

//     // If server returned 401/403 or UI flow failed with reason that indicates session,
//     // attempt auto-login in same context and retry UI flow.
//     debug("first UI attempt failed:", res);
//     if (res.reason === "UI_FLOW_ERROR" || res.reason === "NO_RESPONSE" || (res.body && res.body.error) || res.status === 401 || res.status === 403) {
//       debug("attempting auto-login + retry in same context");
//       const login = await doLogin(context, page);
//       if (!login.ok) {
//         resultOut({ ok: false, reason: "LOGIN_FAILED", login });
//         await browser.close();
//         process.exit(1);
//       }

//       // retry UI punch
//       res = await uiPunch(page, mode);
//       if (res.ok) {
//         resultOut({ ok: true, mode, status: res.status, body: res.body, locationUsed: res.usedLocation });
//         await browser.close();
//         process.exit(0);
//       } else {
//         resultOut({ ok: false, reason: "RETRY_FAILED", punch: res });
//         await browser.close();
//         process.exit(1);
//       }
//     }

//     // hard failure
//     resultOut({ ok: false, reason: "PUNCH_FAILED", detail: res });
//     await browser.close();
//     process.exit(1);
//   } catch (e) {
//     resultOut({ ok: false, error: "UNEXPECTED_ERROR", detail: String(e) });
//     await browser.close();
//     process.exit(1);
//   }
// })();
