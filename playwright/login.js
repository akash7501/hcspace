import { chromium } from 'playwright';
import fs from 'fs';

const SESSION_FILE = 'session.json';
const LOGIN_URL = 'https://atlas.humancloud.dev/login';

/** 🔐 STATIC CREDENTIALS (TEMPORARY) */
const EMAIL = 'akash.chavan@humancloud.co.in';
const PASSWORD = 'Akash@7501';

function send(obj, code = 0) {
  process.stdout.write(JSON.stringify(obj));
  process.exit(code);
}

(async () => {
  try {
    const browser = await chromium.launch({
      headless: true,
      args: [
        '--disable-dev-shm-usage',
        '--disable-blink-features=AutomationControlled',
      ],
    });

    const context = await browser.newContext({
      storageState: fs.existsSync(SESSION_FILE)
        ? SESSION_FILE
        : undefined,
    });

    // 🚫 Block heavy resources (speed boost)
    await context.route('**/*', route => {
      const type = route.request().resourceType();
      if (['image', 'font', 'media'].includes(type)) {
        route.abort();
      } else {
        route.continue();
      }
    });

    const page = await context.newPage();

    // 🟢 Try landing page first (reuse session)
    await page.goto('https://atlas.humancloud.dev', {
      waitUntil: 'domcontentloaded',
    });

    if (!page.url().includes('/login')) {
      const state = await context.storageState();
      fs.writeFileSync(SESSION_FILE, JSON.stringify(state, null, 2));
      await browser.close();

      return send({
        ok: true,
        action: 'login',
        reused: true,
      });
    }

    // 🔐 Login flow
    await page.goto(LOGIN_URL, { waitUntil: 'domcontentloaded' });

    await page.fill('input[type="email"]', EMAIL);
    await page.fill('input[type="password"]', PASSWORD);

    await Promise.all([
      page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
      page.click('button:has-text("Sign in")'),
    ]);

    // ✅ Save session
    const state = await context.storageState();
    fs.writeFileSync(SESSION_FILE, JSON.stringify(state, null, 2));

    await browser.close();

    send({
      ok: true,
      action: 'login',
      reused: false,
    });
  } catch (err) {
    send(
      {
        ok: false,
        action: 'login',
        error: err.message || 'LOGIN_FAILED',
      },
      1
    );
  }
})();
