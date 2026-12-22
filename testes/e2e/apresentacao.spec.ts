import { expect, test } from '@playwright/test';

const PAGINA = 'http://127.0.0.1:4231/apresentacao/';

test('A1: no celular, o título e a ligação para o quadro cabem na primeira tela', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto(PAGINA);
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
  const ligacao = page.getByRole('link', { name: 'Abrir o quadro de pedidos' });
  await expect(ligacao).toBeInViewport({ ratio: 1 });
  await ligacao.click();
  await expect(page.getByRole('heading', { name: 'Quadro de pedidos' })).toBeVisible();
});

test('A3: trocar o perigo pelo teclado muda a providência e o telefone', async ({ page }) => {
  await page.goto(PAGINA);
  const resposta = page.getByRole('status');
  await expect(resposta).toContainText('193');
  await page.getByRole('radio', { name: 'Cheiro de gás' }).focus();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('radio', { name: 'Algo caindo do alto' })).toBeChecked();
  await expect(resposta).toContainText('Impeça a passagem embaixo');
  await expect(resposta).toContainText('199');
});

for (const width of [375, 768, 1280]) {
  test(`em ${width} pixels, a página não rola para o lado nem chama outro endereço`, async ({ page }) => {
    const externos: string[] = [];
    page.on('request', (pedido) => { if (new URL(pedido.url()).host !== '127.0.0.1:4231') externos.push(pedido.url()); });
    await page.setViewportSize({ width, height: 800 });
    await page.goto(PAGINA);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(externos).toEqual([]);
  });
}
