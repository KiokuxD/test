import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('D:/OpenCode/node_modules/playwright');

const ROOT = 'D:/OpenCode/student-parttime-video';
const OUT = process.argv[2] || path.join(ROOT, 'out', 'student-parttime-jobs.mp4');
const FPS = 30;
const DURATION_MS = 378000;
const CHROME = 'C:/Users/kienq/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe';
const FFMPEG = 'C:/msys64/ucrt64/bin/ffmpeg.exe';

mkdirSync(path.dirname(OUT), { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('pageerror', e => console.error('PAGEERROR', e.message));
await page.goto('file:///' + ROOT + '/index.html?render=1', { waitUntil: 'load' });
await page.waitForFunction(() => window.__ready === true, { timeout: 30000 });

const ffmpeg = spawn(FFMPEG, [
  '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT
], { stdio: ['pipe', 'inherit', 'inherit'] });

const ffmpegDone = new Promise((resolve, reject) => {
  ffmpeg.on('close', code => code === 0 ? resolve() : reject(new Error('ffmpeg exit ' + code)));
  ffmpeg.on('error', reject);
});

const total = Math.round(DURATION_MS / 1000 * FPS);
const t0 = Date.now();
let lastLog = 0;

for (let i = 0; i < total; i++) {
  const ms = i * (1000 / FPS);
  await page.evaluate(t => window.__seek(t), ms);
  const png = await page.screenshot({ type: 'png' });
  if (!ffmpeg.stdin.write(png)) await new Promise(r => ffmpeg.stdin.once('drain', r));
  if (Date.now() - lastLog > 15000) {
    lastLog = Date.now();
    const done = i + 1;
    const rate = done / ((Date.now() - t0) / 1000);
    console.log(`frame ${done}/${total} (${(done / total * 100).toFixed(1)}%) ${rate.toFixed(1)} fps, eta ${Math.round((total - done) / rate)}s`);
  }
}
ffmpeg.stdin.end();
await ffmpegDone;
await browser.close();
console.log('DONE', OUT, 'in', Math.round((Date.now() - t0) / 1000) + 's');
