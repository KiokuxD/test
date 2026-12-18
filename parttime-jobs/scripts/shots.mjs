import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('D:/OpenCode/node_modules/playwright');
const CHROME = 'C:/Users/kienq/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe';

const DEFAULT = [0.9, 3.2, 6.1, 9, 13, 20.5, 23.8, 25.1, 27.4, 31, 34.2, 38, 41.5, 44.6, 48.4, 50.2, 53.2, 56, 59.2, 62.2, 65.4, 68.6, 72, 75.2, 79.3, 82.4, 85.2, 88.2, 89.6];
const args = process.argv.slice(2);
const times = args.length ? args.map(Number) : DEFAULT;
const dir = 'D:/OpenCode/student-parttime-video/.shots';
mkdirSync(dir, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
await page.goto('file:///D:/OpenCode/student-parttime-video/index.html?render=1', { waitUntil: 'load' });
await page.waitForFunction(() => window.__ready === true, { timeout: 30000 });

for (const t of times) {
  await page.evaluate(ms => window.__seek(ms), t * 1000);
  await page.waitForTimeout(30);
  await page.screenshot({ path: `${dir}/t${String(t).replace('.', '_')}.png` });
}
console.log('shots', times.length, 'errors', errors.length ? errors : 'none');
await browser.close();
