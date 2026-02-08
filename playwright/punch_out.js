// automation/punch_out.js
import { chromium } from 'playwright';
import fs from 'fs';

const note = process.argv.slice(2).join(' ');
const GEO = { latitude: 18.55073865, longitude: 73.7942770 };

function send(obj, code = 0) {
  process.stdout.write(JSON.stringify(obj));
  process.exit(code);
}

(async () => {
  let serverResponse = null;

  try {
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

    // Capture backend response
    page.on('response', async (r) => {
      if (r.url().includes('/api/v1/timesheets/punch-out')) {
        try {
          serverResponse = { status: r.status(), body: await r.json() };
        } catch {
          serverResponse = { status: r.status(), body: null };
        }
      }
    });
//     const punchOutResponse = await page.waitForResponse(
//   r =>
//     r.url().includes('/api/v1/timesheets/punch-out') &&
//     r.status() === 201,
//   { timeout: 20000 }
// );

// let body = null;
// try {
//   body = await punchOutResponse.json();
// } catch {
//   body = null;
// }


    await page.goto('https://atlas.humancloud.dev/dashboard', {
      waitUntil: 'domcontentloaded',
    });

    if (page.url().includes('/login')) {
      throw new Error('SESSION_EXPIRED');
    }

    // ✅ WAIT FOR PUNCH OUT BUTTON DIRECTLY
    const punchOutBtn = page.locator('button', { hasText: /^Punch Out$/ });

    await punchOutBtn.waitFor({ state: 'visible', timeout: 20000 });

    // 🔑 wait until enabled (THIS was the blocker)
    await page.waitForFunction(() => {
      const btn = [...document.querySelectorAll('button')]
        .find(b => b.textContent?.trim() === 'Punch Out');
      return btn && !btn.disabled;
    }, { timeout: 30000 });

    // Click → opens modal
    await punchOutBtn.click();

    // Modal
    const modal = page.locator('div[role="dialog"]');
    await modal.waitFor({ timeout: 10000 });

    if (note) {
      await modal.locator('textarea').fill(note);
    }

    // Confirm inside modal
    const confirmBtn = modal.locator('button', { hasText: /^Punch Out$/ });

    await page.waitForFunction(() => {
      const btn = [...document.querySelectorAll('button')]
        .find(b => b.textContent?.trim() === 'Punch Out' && !b.disabled);
      return btn;
    });

    await confirmBtn.click();

    // Backend = truth
    await page.waitForResponse(
      r => r.url().includes('/api/v1/timesheets/punch-out') && r.status() === 201,
      { timeout: 20000 }
    );

    await browser.close();

    send({ ok: true, action: 'punch_out', note, server: serverResponse });

  } catch (err) {
    send({
      ok: false,
      action: 'punch_out',
      note,
      error: err?.message || 'PUNCH_OUT_FAILED',
    }, 1);
  }
})();
