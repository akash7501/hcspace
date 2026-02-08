import { chromium } from 'playwright';
import fs from 'fs';

const SESSION_FILE = 'session.json';

// -------------------------
// CLI ARGS
// -------------------------
const action = process.argv[2] || 'login'; // login | in | out
const note = process.argv.slice(3).join(' ');

// -------------------------
// HELPERS
// -------------------------
function sendResult(obj, exitCode = 0) {
  process.stdout.write(JSON.stringify(obj));
  process.exit(exitCode);
}

function log(msg) {
  process.stderr.write(msg + '\n');
}

const GEO = {
  latitude: 18.55073865,
  longitude: 73.79427777,
};

// -------------------------
// LOGIN FUNCTION
// -------------------------
async function login(browser) {
  log('🔐 Performing login');

  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto('https://atlas.humancloud.dev/login', {
    waitUntil: 'domcontentloaded',
  });

  await page.fill('input[type="email"]', 'akash.chavan@humancloud.co.in');
  await page.fill('input[type="password"]', 'Akash@7501');
  await page.click('button[type="submit"]');

  await page.waitForURL('**/dashboard', { timeout: 20000 });

  await context.storageState({ path: SESSION_FILE });
  await context.close();

  log('💾 Session refreshed');
}

// -------------------------
// MAIN
// -------------------------
(async () => {
  let serverResponse = null;

  try {
    if (!['login', 'in', 'out'].includes(action)) {
      throw new Error('INVALID_ACTION');
    }

    const browser = await chromium.launch({
      headless: false,
      slowMo: 50,
    });

    // -------------------------
    // LOGIN ONLY
    // -------------------------
    if (action === 'login') {
      await login(browser);
      await browser.close();

      return sendResult({
        ok: true,
        action: 'login',
      });
    }

    // -------------------------
    // ENSURE SESSION
    // -------------------------
    if (!fs.existsSync(SESSION_FILE)) {
      await login(browser);
    }

    // -------------------------
    // CONTEXT WITH SESSION
    // -------------------------
    let context = await browser.newContext({
      storageState: SESSION_FILE,
      geolocation: GEO,
      permissions: ['geolocation'],
    });

    let page = await context.newPage();

    page.on('response', async (r) => {
      if (
        r.url().includes('/timesheets/punch-in') ||
        r.url().includes('/timesheets/punch-out')
      ) {
        try {
          serverResponse = {
            status: r.status(),
            body: await r.json(),
          };
        } catch {
          serverResponse = {
            status: r.status(),
            error: 'FAILED_TO_PARSE_JSON',
          };
        }
      }
    });

    await page.goto('https://atlas.humancloud.dev/dashboard', {
      waitUntil: 'domcontentloaded',
    });

    // -------------------------
    // SESSION EXPIRED → RELOGIN
    // -------------------------
    if (page.url().includes('/login')) {
      log('♻️ Session expired, relogin');

      await context.close();
      await login(browser);

      context = await browser.newContext({
        storageState: SESSION_FILE,
        geolocation: GEO,
        permissions: ['geolocation'],
      });
      page = await context.newPage();
      await page.goto('https://atlas.humancloud.dev/dashboard');
    }

    // -------------------------
    // PUNCH IN
    // -------------------------
    if (action === 'in') {
      await page.waitForSelector('button:has-text("Punch In")', { timeout: 15000 });
      await page.click('button:has-text("Punch In")');

      await page.waitForResponse(
        r => r.url().includes('/timesheets/punch-in') && r.status() === 201,
        { timeout: 15000 }
      );
    }

    // -------------------------
    // PUNCH OUT
    // -------------------------
    if (action === 'out') {
      if (note) {
        await page.waitForSelector('textarea', { timeout: 5000 });
        await page.fill('textarea', note);
      }

      await page.waitForSelector('button:has-text("Punch Out")', { timeout: 15000 });
      await page.click('button:has-text("Punch Out")');

      await page.waitForResponse(
        r => r.url().includes('/timesheets/punch-out') && r.status() === 201,
        { timeout: 15000 }
      );
    }

    await browser.close();

    // -------------------------
    // FINAL RESULT → RUST
    // -------------------------
    sendResult({
      ok: true,
      action,
      note: note || null,
      server: serverResponse,
    });

  } catch (err) {
    sendResult({
      ok: false,
      action,
      error: err?.message || 'UNKNOWN_ERROR',
    }, 1);
  }
})();
