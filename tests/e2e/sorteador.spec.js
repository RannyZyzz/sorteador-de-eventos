import { test, expect } from '@playwright/test';
import { buildPixPayload, PIX_KEY } from '../../src/pix.js';

const sampleState = {
  config: {
    title: 'Festa da Escola',
    subtitle: 'Sorteio de brindes',
    winnerText: 'Parabéns!',
    drawButtonText: 'Escolha um prêmio',
    newDrawText: 'Novo sorteio',
    uniqueDraw: true,
    soundEnabled: false,
    countdownSeconds: 1,
    countdownInterval: 1,
    accentColor: '#5B4BFF',
    stageColor: '#1B1464',
    textColor: '#FFFFFF',
    logo: '',
    backgroundImage: '',
    participantsFileName: 'lista-teste',
    days: [{ date: 'Hoje', prizes: [{ name: 'Kit escolar', category: 'Geral', image: '' }] }]
  },
  participants: [
    { key: 'E2E-1', name: 'Ana Ribeiro', company: 'Turma A' },
    { key: 'E2E-2', name: 'Bruno Martins da Silva Santos', company: 'Turma B' }
  ],
  blockedKeys: [],
  history: []
};

async function seed(page) {
  await page.addInitScript((state) => {
    localStorage.setItem('sorteador-de-eventos:v1', JSON.stringify(state));
  }, sampleState);
}

test('landing page is indexable and explains the sorteador', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toContainText('Sorteio de prêmios para eventos');
  await expect(page.getByRole('link', { name: 'Abrir o app' }).first()).toBeVisible();
  await expect(page.locator('body')).toContainText('sorteador online');
  await expect(page.locator('body')).toContainText('sorteador de nomes');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://sorteador.rannyzyzz.com.br/');
  const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
  expect(jsonLd).toContain('WebApplication');
  expect(jsonLd).toContain('FAQPage');
  expect(jsonLd).toContain('VideoObject');
  await expect(page.locator('#veja-como-funciona video')).toHaveAttribute('playsinline', '');
  await expect(page.locator('#veja-como-funciona video')).not.toHaveAttribute('autoplay', '');
});

test('energy drink modal opens on landing and config, never on the draw screen', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Buy me an energy drink/i }).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Curtiu? Me paga um energético!');
  await expect(dialog.locator('#energy-payload')).toHaveValue(buildPixPayload());
  await expect(dialog.locator('#energy-key')).toHaveText(PIX_KEY);
  await expect(dialog.locator('#energy-qr svg')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await page.goto('/config');
  await expect(page.getByRole('button', { name: /Buy me an energy drink/i }).first()).toBeVisible();

  await seed(page);
  await page.goto('/sorteio');
  await expect(page.getByRole('button', { name: /Buy me an energy drink/i })).toHaveCount(0);
});

test('config page saves prizes and pasted participants in the browser', async ({ page }) => {
  await page.goto('/config');
  await page.locator('#title').fill('Culto de domingo');
  await page.locator('#pasteList').fill('Marina Lopes\nPaulo Dias;Coral');
  await page.locator('#applyPaste').click();
  await expect(page.locator('.status')).toContainText('2 participante');
  await page.locator('#save').click();
  await expect(page.locator('#toast')).toContainText('salva');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('sorteador-de-eventos:v1')));
  expect(stored.config.title).toBe('Culto de domingo');
  expect(stored.participants).toHaveLength(2);
});

test('draw screen selects a prize, counts down and shows a winner', async ({ page }) => {
  await seed(page);
  await page.goto('/sorteio');
  await expect(page.locator('.stage-title')).toHaveText('Festa da Escola');
  await page.locator('[data-select-prize]').first().click();
  await page.locator('#drawBtn').click();
  await expect(page.locator('.winner-heading')).toHaveText('Parabéns!', { timeout: 10000 });
  await expect(page.locator('.winner-name')).toBeVisible();
  await expect(page.locator('.winner-prize')).toHaveText('Kit escolar');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('sorteador-de-eventos:v1')));
  expect(stored.history).toHaveLength(1);
});

test('default prize cards show illustrations instead of an empty image area', async ({ page }) => {
  await page.goto('/sorteio');
  const images = page.locator('.prize-option img');
  await expect(images).toHaveCount(3);
  await expect(images.nth(0)).toHaveAttribute('src', /kit-brindes\.svg/);
  await expect(images.nth(1)).toHaveAttribute('src', /fone-sem-fio\.svg/);
  await expect(images.nth(2)).toHaveAttribute('src', /vale-presente\.svg/);
  await expect(page.locator('.prize-image-empty')).toHaveCount(0);
});

test('prize without image uses the gift placeholder', async ({ page }) => {
  await seed(page);
  await page.goto('/sorteio');
  await expect(page.locator('.prize-option img')).toHaveAttribute('src', /placeholder\.svg/);
});

test('draw screen offers discreet links back to config and home', async ({ page }) => {
  await seed(page);
  await page.goto('/sorteio');
  await expect(page.getByRole('link', { name: 'Configurações' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Site' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Buy me an energy drink/i })).toHaveCount(0);
  await page.getByRole('link', { name: 'Configurações' }).click();
  await expect(page).toHaveURL(/\/config$/);
});

test('theme switcher offers light, dark and system and persists the choice', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Claro' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Escuro' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sistema' })).toBeVisible();
  await page.getByRole('button', { name: 'Escuro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await page.evaluate(() => localStorage.getItem('sorteador-de-eventos:theme'))).toBe('dark');
  await page.goto('/config');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Sistema' }).click();
  expect(await page.evaluate(() => localStorage.getItem('sorteador-de-eventos:theme'))).toBe('system');
});

test('unique draw does not repeat a winner', async ({ page }) => {
  await seed(page);
  await page.goto('/sorteio');
  await page.locator('[data-select-prize]').first().click();
  await page.locator('#drawBtn').click();
  await expect(page.locator('.winner-name')).toBeVisible({ timeout: 10000 });
  const first = await page.locator('.winner-name').textContent();
  await page.locator('#newDraw').click();
  await page.locator('[data-select-prize]').first().click();
  await page.locator('#drawBtn').click();
  await expect(page.locator('.winner-name')).toBeVisible({ timeout: 10000 });
  const second = await page.locator('.winner-name').textContent();
  expect(second).not.toBe(first);
});
