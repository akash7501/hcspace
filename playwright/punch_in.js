import { chromium } from 'playwright';
import fs from 'fs';

const GEO = { latitude: 18.55073865, longitude: 73.7942770 };

function send(obj, code = 0) {
  process.stdout.write(JSON.stringify(obj));
  process.exit(code);
}

(async () => {
  let serverResponse = null;

  try {
    // ---- session must exist ----
    if (!fs.existsSync('session.json')) {
      throw new Error('SESSION_NOT_FOUND');
    }

    const browser = await chromium.launch({ headless: true });

    const context = await browser.newContext({
      storageState: 'session.json',
      geolocation: GEO,
      permissions: ['geolocation'],
    });

    const page = await context.newPage();

    // ---- capture backend response (SOURCE OF TRUTH) ----
   page.on('response', async (r) => {
  if (r.url().includes('/api/v1/timesheets/punch-in')) {
    try {
      const ct = r.headers()['content-type'] || '';

      if (ct.includes('application/json')) {
        serverResponse = {
          status: r.status(),
          body: await r.json(),
        };
      } else {
        serverResponse = {
          status: r.status(),
          body: await r.text(),
        };
      }
    } catch {
      serverResponse = {
        status: r.status(),
        body: null,
        note: 'Response body already consumed by browser',
      };
    }
  }
});


    // ---- open dashboard ----
    await page.goto('https://atlas.humancloud.dev/dashboard', {
      waitUntil: 'domcontentloaded',
    });

    // ---- session expired ----
    if (page.url().includes('/login')) {
      throw new Error('SESSION_EXPIRED');
    }

    // ---- REAL Punch In button ----
    const punchInBtn = page.locator('button', { hasText: 'Punch In' });

    await punchInBtn.waitFor({ state: 'visible', timeout: 15000 });

    // ensure enabled (React validation / geo ready)
    await page.waitForFunction(
      btn => !btn.disabled,
      await punchInBtn.elementHandle()
    );

    // ---- CLICK ----
    await punchInBtn.click();

    // ---- wait for backend confirmation ----
    await page.waitForResponse(
      r =>
        r.url().includes('/api/v1/timesheets/punch-in') &&
        r.status() === 201,
      { timeout: 15000 }
    );

    await browser.close();

    send({
      ok: true,
      action: 'punch_in',
      server: serverResponse,
    });

  } catch (err) {
    send(
      {
        ok: false,
        action: 'punch_in',
        error: err?.message || 'PUNCH_IN_FAILED',
      },
      1
    );
  }
})();
