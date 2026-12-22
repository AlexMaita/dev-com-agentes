import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const QUADRO = 'http://127.0.0.1:4233/';
const unico = (titulo: string) => `${titulo} ${Date.now()}`;

async function registrar(page: Page, titulo: string) {
  await page.getByRole('textbox', { name: 'Título' }).fill(titulo);
  await page.getByRole('textbox', { name: 'Local' }).fill('Garagem, vaga 12');
  await page.getByRole('button', { name: 'Registrar pedido' }).click();
  await expect(page.getByRole('status')).toHaveText(/Pedido \d+ registrado\./);
}

test('P1, P11: o pedido registrado aparece na lista e os campos ficam vazios', async ({ page }) => {
  const titulo = unico('Lâmpada queimada');
  await page.goto(QUADRO);
  await registrar(page, titulo);
  await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Título' })).toBeEmpty();
});

test('P2, P11: sem título e local, o erro aparece ao lado de cada campo e nada é registrado', async ({ page }) => {
  await page.goto(QUADRO);
  const antes = await page.getByRole('listitem').count();
  await page.getByRole('button', { name: 'Registrar pedido' }).click();
  await expect(page.getByRole('textbox', { name: 'Título' })).toHaveAccessibleDescription(/pelo menos 3 caracteres/);
  await expect(page.getByRole('textbox', { name: 'Local' })).toHaveAccessibleDescription(/pelo menos 2 caracteres/);
  await expect(page.getByRole('textbox', { name: 'Título' })).toBeFocused();
  await expect(page.getByRole('listitem')).toHaveCount(antes);
});

test('P5, P11: concluir tira o pedido dos abertos e guarda a data, sem recarregar', async ({ page }) => {
  const titulo = unico('Torneira pingando');
  await page.goto(QUADRO);
  let recarregou = false;
  page.on('framenavigated', () => { recarregou = true; });
  await registrar(page, titulo);
  await page.getByRole('button', { name: `: ${titulo}` }).click();
  await expect(page.getByRole('status')).toHaveText(/Pedido \d+ concluído\./);
  await expect(page.getByRole('heading', { name: titulo })).toBeHidden();
  await page.getByRole('radio', { name: 'Concluídos' }).click();
  const item = page.getByRole('listitem').filter({ hasText: titulo });
  await expect(item).toContainText(`Concluído em ${new Date().toLocaleDateString('pt-BR')}`);
  expect(recarregou).toBe(false);
});

test('P12: o rascunho do endereço preenche os campos e só é registrado depois do clique', async ({ page }) => {
  const titulo = unico('Vazamento na casa de bombas');
  await page.goto(`${QUADRO}#${new URLSearchParams({ rascunho: '1', titulo, local: 'Casa de bombas', descricao: 'Prazo 28/12' })}`);
  await expect(page.getByText('Este rascunho foi preenchido por um agente.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Descrição (opcional)' })).toHaveValue('Prazo 28/12');
  await expect(page.getByRole('heading', { name: titulo })).toBeHidden();
  await page.getByRole('button', { name: 'Registrar pedido' }).click();
  await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
});
