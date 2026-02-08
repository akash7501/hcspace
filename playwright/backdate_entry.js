import { chromium } from 'playwright';
import fs from 'fs';

/* =========================
   CLI
   -------------------------
   Manual:
     node backdate_entry.js 2026-02-02 8 "Worked on export"

   Auto:
     node backdate_entry.js --auto 8 "Backlog work"
========================= */

const args = process.argv.slice(2);

const IS_AUTO = args[0] === '--auto';
const DATE = IS_AUTO ? null : args[0];
const HOURS = IS_AUTO ? args[1] || '8' : args[1] || '8';
const DESC = IS_AUTO
  ? args.slice(2).join(' ') || 'Backdated entry'
  : args.slice(2).join(' ') || 'Backdated entry';

/* =========================
   CONSTANTS
========================= */

const SESSION_FILE = 'session.json';
const GEO = { latitude: 18.55073865, longitude: 73.7942770 };

/* =========================
   HELPERS
========================= */

function send(obj, code = 0) {
  process.stdout.write(JSON.stringify(obj));
  process.exit(code);
}

function yesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function isWithinLast30Days(dateStr) {
  const today = new Date();
  const target = new Date(dateStr);
  const diff = Math.floor((today - target) / 86400000);
  return diff >= 1 && diff <= 30;
}

async function clearAndType(page, locator, value) {
  await locator.click();
  await page.keyboard.down('Control');
  await page.keyboard.press('KeyA');
  await page.keyboard.up('Control');
  await page.keyboard.type(value, { delay: 40 });
  await page.keyboard.press('Tab'); // 🔴 REQUIRED for React validation
}

/* =========================
   CORE FORM SUBMIT
========================= */

async function submitBackdateForm(page, dayNumber, hours, desc) {
  // DATE
  await page.locator('text=Pick a date').click();

  const calendar = page.locator('[role="dialog"], [role="grid"]').last();

  const dayBtn = calendar.locator(
    'button:not([disabled])',
    { hasText: String(dayNumber) }
  ).first();

  await dayBtn.waitFor({ timeout: 5000 });
  await dayBtn.click();

  // HOURS
  const hoursInput = page
    .locator('label:has-text("Hours Worked")')
    .locator('..')
    .locator('input');

  await clearAndType(page, hoursInput, hours);

  // REASON
  const reasonBtn = page
    .locator('label:has-text("Reason for Missing Entry")')
    .locator('..')
    .locator('button');

  await reasonBtn.click();
  await page.locator('[role="option"]').first().click();

  // DESCRIPTION
  const descInput = page
    .locator('label:has-text("Work Description")')
    .locator('..')
    .locator('textarea');

  await clearAndType(page, descInput, desc);

  // SUBMIT
  const submitBtn = page.locator('button:has-text("Submit Request")');

  await page.waitForFunction(
    btn => !btn.disabled,
    await submitBtn.elementHandle()
  );

  const waitForApi = page.waitForResponse(
    r =>
      r.url().includes('/timesheets') &&
      (r.status() === 200 || r.status() === 201),
    { timeout: 20000 }
  );

  await submitBtn.click();
  await waitForApi;
}

/* =========================
   MAIN
========================= */

(async () => {
  try {
    if (!fs.existsSync(SESSION_FILE)) {
      throw new Error('SESSION_NOT_FOUND');
    }

    const browser = await chromium.launch({ headless: true });

    const context = await browser.newContext({
      storageState: SESSION_FILE,
      geolocation: GEO,
      permissions: ['geolocation'],
    });

    const page = await context.newPage();

    /* =========================
       OPEN TIMESHEET → CALENDAR
    ========================= */

    await page.goto('https://atlas.humancloud.dev/timesheet', {
      waitUntil: 'domcontentloaded',
    });

    if (page.url().includes('/login')) {
      throw new Error('SESSION_EXPIRED');
    }

    await page.locator('button', { hasText: 'Calendar' }).click();

    /* =========================
       MANUAL MODE
    ========================= */

    if (!IS_AUTO) {
      const dateVal = DATE || yesterday();

      if (!isWithinLast30Days(dateVal)) {
        throw new Error('INVALID_BACKDATE_RANGE');
      }

      const day = parseInt(dateVal.slice(-2), 10);

      await page.locator('button', { hasText: 'Add Backdated Entry' }).click();
      await page.waitForSelector('text=New Backdated Entry Request');

      await submitBackdateForm(page, day, HOURS, DESC);
    }

    /* =========================
       AUTO MODE
    ========================= */

    if (IS_AUTO) {
      const missingDays = page.locator(
        'div[class*="missing"], div[class*="red"] button:not([disabled])'
      );

      const count = await missingDays.count();

      if (count === 0) {
        await browser.close();
        send({
          ok: true,
          action: 'auto-backdate',
          message: 'No missing days found',
        });
      }

      for (let i = 0; i < count; i++) {
        const text = await missingDays.nth(i).textContent();
        const day = parseInt(text.trim(), 10);

        await page.locator('button', { hasText: 'Add Backdated Entry' }).click();
        await page.waitForSelector('text=New Backdated Entry Request');

        await submitBackdateForm(page, day, HOURS, DESC);

        await page.waitForTimeout(800); // stability
      }
    }

    await browser.close();

    send({
      ok: true,
      action: IS_AUTO ? 'auto-backdate' : 'backdate',
    });

  } catch (err) {
    send(
      {
        ok: false,
        action: 'backdate',
        error: err?.message || 'BACKDATE_FAILED',
      },
      1
    );
  }
})();
