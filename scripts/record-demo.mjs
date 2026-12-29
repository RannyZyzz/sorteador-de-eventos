import { chromium } from '@playwright/test';
import { mkdirSync, rmSync } from 'node:fs';

const base = process.env.DEMO_URL || 'http://127.0.0.1:4173';
const outDir = '/tmp/sorteador-video/raw';
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

async function zoom(page, selector, scale = 1.16) {
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  await page.evaluate(({ selector, scale }) => {
    document.documentElement.style.zoom = String(scale);
    document.querySelector(selector)?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, { selector, scale });
}

async function unzoom(page) {
  await page.evaluate(() => {
    document.documentElement.style.zoom = '1';
  });
}

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
  locale: 'pt-BR',
  recordVideo: { dir: outDir, size: { width: 1920, height: 1080 } }
});
const page = await context.newPage();
page.setDefaultTimeout(15000);

await page.goto(base + '/');
await page.waitForTimeout(5600);

await page.getByRole('link', { name: 'Abrir o app' }).first().click();
await page.waitForURL('**/config');
await page.waitForTimeout(1600);

await zoom(page, '#title', 1.1);
await page.locator('#title').fill('Festa da Comunidade');
await page.waitForTimeout(800);
await page.locator('#logoFile').setInputFiles('/workspace/public/favicon.svg');
await page.waitForTimeout(2600);
await unzoom(page);

await zoom(page, '.prizes', 1.12);
await page.waitForTimeout(1800);
await page.locator('[data-prize-name="0:0"]').fill('Kit de brindes');
await page.locator('[data-prize-file="0:1"]').setInputFiles('/workspace/public/prizes/fone-sem-fio.svg');
await page.waitForTimeout(2800);
await unzoom(page);

await zoom(page, '#participantsFile', 1.12);
await page.locator('#participantsFile').setInputFiles('/workspace/public/exemplo-participantes.csv');
await page.waitForTimeout(2200);
await page.locator('#pasteList').fill('Marina Lopes;Coral;P101\nPaulo Dias;Recepção;P102');
await page.waitForTimeout(1800);
await unzoom(page);

await page.locator('#saveTop').click();
await page.waitForTimeout(1200);
await page.locator('#openDraw').click();
await page.waitForURL('**/sorteio');
await page.waitForTimeout(2000);

await zoom(page, '.prize-grid', 1.1);
await page.locator('[data-select-prize="0:0"]').click();
await page.waitForTimeout(1200);
await unzoom(page);
await page.locator('#drawBtn').click();
await page.locator('.winner-heading').waitFor({ timeout: 15000 });
await page.waitForTimeout(5200);

await page.goto(base + '/config');
await page.locator('#exportHistory').scrollIntoViewIfNeeded();
await zoom(page, '.history-list', 1.12);
await page.waitForTimeout(2400);
const downloadPromise = page.waitForEvent('download');
await page.locator('#exportHistory').click();
await downloadPromise;
await page.waitForTimeout(2800);
await unzoom(page);
await page.waitForTimeout(1200);

await context.close();
await browser.close();
console.log('RECORD_OK');
