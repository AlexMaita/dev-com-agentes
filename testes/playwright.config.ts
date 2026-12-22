import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const raiz = fileURLToPath(new URL('..', import.meta.url));

/** Um navegador só. No computador, o Chrome instalado; no GitHub Actions, o Chromium que o próprio Playwright baixa. */
export default defineConfig({
  testDir: 'e2e',
  outputDir: '../resultados-playwright',
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never', outputFolder: '../relatorio-playwright' }]] : 'list',
  expect: { timeout: 5_000 },
  use: {
    ...devices['Desktop Chrome'],
    ...(!process.env.CI && { channel: 'chrome' }),
    locale: 'pt-BR',
    actionTimeout: 5_000,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node tela/ligar.ts',
    cwd: raiz,
    url: 'http://127.0.0.1:4232/',
    env: { SEM_EXEMPLOS: '1', ZELO_BANCO: '.dados/testes.sqlite' },
    timeout: 180_000,
    reuseExistingServer: false,
  },
});
