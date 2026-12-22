import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const ENTRADA = 'http://127.0.0.1:4232';
const SENHA = 'cadeado-verde-42';
const BANCO = fileURLToPath(new URL('../../entrar/.dados/testes.sqlite', import.meta.url));
const novoEmail = () => `morador-${crypto.randomUUID()}@example.com`;

/** O limite de tentativas vale por 10 segundos e é o mesmo para todos. Sem zerar, um teste gasta as tentativas do outro. */
test.beforeEach(() => {
  const banco = new DatabaseSync(BANCO);
  banco.exec('delete from rateLimit');
  banco.close();
});

async function cadastrar(page: Page, email: string) {
  await page.goto(`${ENTRADA}/cadastro`);
  await page.getByRole('textbox', { name: 'Nome' }).fill('Pessoa de Teste');
  await page.getByRole('textbox', { name: 'E-mail' }).fill(email);
  await page.getByRole('textbox', { name: 'Senha' }).fill(SENHA);
  await page.getByRole('button', { name: 'Fazer cadastro' }).click();
  await expect(page.getByRole('heading', { name: 'Pessoa de Teste' })).toBeVisible();
}

async function entrar(page: Page, email: string, senha: string) {
  await page.getByRole('textbox', { name: 'E-mail' }).fill(email);
  await page.getByRole('textbox', { name: 'Senha' }).fill(senha);
  // Sem esperar a resposta, a mensagem da tentativa anterior ainda está na tela e a conferência passa cedo demais.
  const resposta = page.waitForResponse('**/sign-in/email');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await resposta;
}

test('sem sessão, a página protegida leva para Entrar', async ({ page }) => {
  await page.goto(`${ENTRADA}/painel`);
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
});

test('quem faz o cadastro já entra e vê o próprio crachá', async ({ page }) => {
  const email = novoEmail();
  await cadastrar(page, email);
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByText('Válido até')).toBeVisible();
});

test('depois de sair, nem o endereço nem o botão Voltar mostram o crachá', async ({ page }) => {
  await cadastrar(page, novoEmail());
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page.getByRole('heading', { name: 'Você está fora' })).toBeVisible();
  await page.goto(`${ENTRADA}/painel`);
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Pessoa de Teste' })).toBeHidden();
});

test('senha errada e e-mail sem cadastro recebem a mesma mensagem', async ({ page }) => {
  const email = novoEmail();
  await cadastrar(page, email);
  await page.getByRole('button', { name: 'Sair' }).click();
  await page.getByRole('link', { name: 'Entrar' }).click();
  for (const tentativa of [email, novoEmail()]) {
    await entrar(page, tentativa, 'senha-errada-99');
    await expect(page.getByText('E-mail e senha não combinam.')).toBeVisible();
  }
});

test('depois de três tentativas seguidas, a quarta pede para esperar', async ({ page }) => {
  await page.goto(`${ENTRADA}/entrar`);
  const email = novoEmail();
  for (let i = 0; i < 3; i++) {
    await entrar(page, email, 'senha-errada-99');
    await expect(page.getByText('E-mail e senha não combinam.')).toBeVisible();
  }
  await entrar(page, email, 'senha-errada-99');
  await expect(page.getByText('Muitas tentativas')).toBeVisible();
});
