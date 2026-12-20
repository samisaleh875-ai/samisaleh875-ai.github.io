import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const beforeDir = path.join(root, 'before');
const afterDir = path.join(root, 'after');
const outDir = path.join(afterDir, 'visual-preview');
await mkdir(outDir, { recursive: true });

function serve(dir, port) {
  const child = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dir], { stdio: 'ignore' });
  return child;
}
const servers = [serve(beforeDir, 8765), serve(afterDir, 8766)];
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
try {
  for (const [label, port] of [['before', 8765], ['after', 8766]]) {
    for (const width of [360, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 1000 }, deviceScaleFactor: 1, isMobile: width === 360, hasTouch: width === 360 });
      page.on('pageerror', error => console.error(label, width, 'pageerror:', error.message));
      await page.goto(`http://127.0.0.1:${port}/?jqt=bronze`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(3500);
      await page.screenshot({ path: path.join(outDir, `${label}-${width}.png`), fullPage: false });
      await page.close();
    }
  }
} finally {
  await browser.close();
  for (const server of servers) server.kill();
}
